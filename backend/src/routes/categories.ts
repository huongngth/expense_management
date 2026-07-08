import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();
const prisma = new PrismaClient();

// Apply auth middleware to all endpoints in this file
router.use(authenticateToken);

const endOfDay = (date: Date) => {
  const result = new Date(date);
  result.setHours(23, 59, 59, 999);
  return result;
};

const sumCategoryTransactions = async (
  userId: string,
  categoryId: string,
  type: string,
  startDate?: Date,
  endDate?: Date
) => {
  const where: any = { userId, categoryId, type };
  if (startDate || endDate) {
    where.transactionDate = {};
    if (startDate) where.transactionDate.gte = startDate;
    if (endDate) where.transactionDate.lte = endDate;
  }

  const aggregate = await prisma.transaction.aggregate({
    where,
    _sum: { amount: true },
  });

  return aggregate._sum.amount || 0;
};

const isDateInsideRange = (date: Date, startDate: Date, endDate: Date) => {
  const time = date.getTime();
  return time >= startDate.getTime() && time <= endOfDay(endDate).getTime();
};

const isDateCoveredByAnyBudget = (date: Date, budgets: any[]) => {
  return budgets.some((budget) => isDateInsideRange(date, budget.startDate, budget.endDate));
};

const getBudgetLimitForPeriod = async (
  userId: string,
  categoryId: string,
  type: string,
  budget: any,
  periodStart: Date
) => {
  const startsBeforePeriod = budget.startDate.getTime() < periodStart.getTime();
  if (!startsBeforePeriod) return budget.amountLimit;

  const prePeriodEnd = new Date(periodStart.getTime() - 1);
  const spentBeforePeriod = prePeriodEnd >= budget.startDate
    ? await sumCategoryTransactions(userId, categoryId, type, budget.startDate, prePeriodEnd)
    : 0;

  return Math.max(budget.amountLimit - spentBeforePeriod, 0);
};

const sumTransactionsCoveredByBudgets = async (
  userId: string,
  categoryId: string,
  type: string,
  budgets: any[],
  startDate?: Date,
  endDate?: Date
) => {
  const where: any = { userId, categoryId, type };
  if (startDate || endDate) {
    where.transactionDate = {};
    if (startDate) where.transactionDate.gte = startDate;
    if (endDate) where.transactionDate.lte = endDate;
  }

  const transactions = await prisma.transaction.findMany({
    where,
    select: { amount: true, transactionDate: true },
  });

  return transactions.reduce((sum, transaction) => {
    return isDateCoveredByAnyBudget(transaction.transactionDate, budgets)
      ? sum + transaction.amount
      : sum;
  }, 0);
};

const calculatePeriodBudget = async (
  userId: string,
  categoryId: string,
  type: string,
  periodStart: Date,
  periodEnd: Date
) => {
  const budgets = await prisma.budget.findMany({
    where: {
      userId,
      categoryId,
      startDate: { lte: periodEnd },
      endDate: { gte: periodStart },
    },
    orderBy: { startDate: 'asc' },
  });

  if (budgets.length === 0) return null;

  let amountLimit = 0;
  let originalAmountLimit = 0;

  for (const budget of budgets) {
    originalAmountLimit += budget.amountLimit;
    amountLimit += await getBudgetLimitForPeriod(userId, categoryId, type, budget, periodStart);
  }

  const amountSpent = await sumTransactionsCoveredByBudgets(
    userId,
    categoryId,
    type,
    budgets,
    periodStart,
    periodEnd
  );
  const percentUsed = amountLimit > 0 ? Math.round((amountSpent / amountLimit) * 100) : 0;

  return {
    id: budgets.map((budget) => budget.id).join(','),
    amountLimit,
    originalAmountLimit,
    amountSpent,
    percentUsed,
    startDate: budgets[0].startDate.toISOString().split('T')[0],
    endDate: budgets[budgets.length - 1].endDate.toISOString().split('T')[0],
    budgetCount: budgets.length,
  };
};

const calculateCumulativeBudget = async (
  userId: string,
  categoryId: string,
  type: string,
  totalSpent: number
) => {
  const budgets = await prisma.budget.findMany({
    where: { userId, categoryId },
    orderBy: { startDate: 'asc' },
  });

  if (budgets.length === 0) return null;

  const transactions = await prisma.transaction.findMany({
    where: { userId, categoryId, type },
    select: { amount: true, transactionDate: true },
  });

  const uncoveredSpent = transactions.reduce((sum, transaction) => {
    return isDateCoveredByAnyBudget(transaction.transactionDate, budgets)
      ? sum
      : sum + transaction.amount;
  }, 0);

  const configuredLimit = budgets.reduce((sum, budget) => sum + budget.amountLimit, 0);
  const amountLimit = configuredLimit + uncoveredSpent;
  const percentUsed = amountLimit > 0 ? Math.round((totalSpent / amountLimit) * 100) : 0;

  return {
    id: budgets.map((budget) => budget.id).join(','),
    amountLimit,
    configuredLimit,
    uncoveredSpent,
    amountSpent: totalSpent,
    percentUsed,
    startDate: budgets[0].startDate.toISOString().split('T')[0],
    endDate: budgets[budgets.length - 1].endDate.toISOString().split('T')[0],
    budgetCount: budgets.length,
  };
};

// GET /api/categories
router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const { startDate, endDate } = req.query;

    let parsedStartDate: Date | undefined;
    let parsedEndDate: Date | undefined;

    if (startDate) {
      parsedStartDate = new Date(String(startDate));
    }
    if (endDate) {
      parsedEndDate = endOfDay(new Date(String(endDate)));
    }

    const categories = await prisma.category.findMany({
      where: { userId },
      orderBy: { name: 'asc' },
    });

    const enriched: any[] = [];

    for (const c of categories) {
      const totalSpent = await sumCategoryTransactions(userId, c.id, c.type, parsedStartDate, parsedEndDate);
      let budgetInfo = null;

      if (parsedStartDate && parsedEndDate) {
        budgetInfo = await calculatePeriodBudget(userId, c.id, c.type, parsedStartDate, parsedEndDate);
      } else {
        budgetInfo = await calculateCumulativeBudget(userId, c.id, c.type, totalSpent);
      }

      enriched.push({
        ...c,
        totalSpent,
        currentBudget: budgetInfo,
      });
    }

    return res.json(enriched);
  } catch (error: any) {
    console.error('Error fetching categories:', error);
    return res.status(500).json({ message: 'Error retrieving categories.' });
  }
});

// POST /api/categories
router.post('/', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const { name, type, icon, color } = req.body;

    if (!name || !type || !icon || !color) {
      return res.status(400).json({ message: 'Name, Type, Icon, and Color are required.' });
    }

    // Check unique for user
    const existing = await prisma.category.findFirst({
      where: { userId, name, type },
    });

    if (existing) {
      return res.status(400).json({ message: 'A category with this name and type already exists.' });
    }

    const category = await prisma.category.create({
      data: {
        name,
        type,
        icon,
        color,
        userId,
      },
    });

    return res.status(201).json(category);
  } catch (error: any) {
    console.error('Error creating category:', error);
    return res.status(500).json({ message: 'Error creating category.' });
  }
});

// PUT /api/categories/:id
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const { id } = req.params;
    const { name, type, icon, color } = req.body;

    // Verify ownership
    const category = await prisma.category.findFirst({
      where: { id, userId },
    });

    if (!category) {
      return res.status(404).json({ message: 'Category not found or access denied.' });
    }

    const updatedCategory = await prisma.category.update({
      where: { id },
      data: {
        name: name !== undefined ? name : category.name,
        type: type !== undefined ? type : category.type,
        icon: icon !== undefined ? icon : category.icon,
        color: color !== undefined ? color : category.color,
      },
    });

    return res.json(updatedCategory);
  } catch (error: any) {
    console.error('Error updating category:', error);
    return res.status(500).json({ message: 'Error updating category.' });
  }
});

// DELETE /api/categories/:id
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const { id } = req.params;

    // Verify ownership
    const category = await prisma.category.findFirst({
      where: { id, userId },
    });

    if (!category) {
      return res.status(404).json({ message: 'Category not found or access denied.' });
    }

    await prisma.category.delete({
      where: { id },
    });

    return res.json({ message: 'Category deleted successfully.' });
  } catch (error: any) {
    console.error('Error deleting category:', error);
    return res.status(500).json({ message: 'Error deleting category.' });
  }
});

export default router;

import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();
const prisma = new PrismaClient();

router.use(authenticateToken);

const endOfDay = (date: Date) => {
  const result = new Date(date);
  result.setHours(23, 59, 59, 999);
  return result;
};

// Helper to calculate dynamic spent for a list of budgets
const enrichBudgets = async (userId: string, budgets: any[]) => {
  const enriched = [];

  for (const b of budgets) {
    // Sum expense transactions in this category within budget's date range
    const aggregate = await prisma.transaction.aggregate({
      where: {
        userId,
        categoryId: b.categoryId,
        type: 'EXPENSE',
        transactionDate: {
          gte: b.startDate,
          lte: endOfDay(b.endDate),
        },
      },
      _sum: {
        amount: true,
      },
    });

    const amountSpent = aggregate._sum.amount || 0;
    const percentUsed = b.amountLimit > 0 ? Math.round((amountSpent / b.amountLimit) * 100) : 0;

    enriched.push({
      id: b.id,
      amountLimit: b.amountLimit,
      amountSpent,
      percentUsed,
      startDate: b.startDate.toISOString().split('T')[0],
      endDate: b.endDate.toISOString().split('T')[0],
      categoryId: b.categoryId,
      category: {
        name: b.category?.name || 'Unknown',
        color: b.category?.color || '#64748B',
      },
    });
  }

  return enriched;
};

const startOfDay = (date: Date) => {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
};

const daysInclusive = (startDate: Date, endDate: Date) => {
  const start = startOfDay(startDate).getTime();
  const end = startOfDay(endDate).getTime();
  return Math.max(0, Math.round((end - start) / 86400000) + 1);
};

const getOverlapRange = (startA: Date, endA: Date, startB: Date, endB: Date) => {
  const startDate = new Date(Math.max(startOfDay(startA).getTime(), startOfDay(startB).getTime()));
  const endDate = new Date(Math.min(endOfDay(endA).getTime(), endOfDay(endB).getTime()));
  if (startDate.getTime() > endDate.getTime()) return null;
  return { startDate, endDate };
};

const getProratedBudgetLimit = (budget: any, rangeStart: Date, rangeEnd: Date) => {
  const overlap = getOverlapRange(budget.startDate, budget.endDate, rangeStart, rangeEnd);
  return overlap ? budget.amountLimit : 0;
};

const isDateInsideRange = (date: Date, startDate: Date, endDate: Date) => {
  const time = date.getTime();
  return time >= startOfDay(startDate).getTime() && time <= endOfDay(endDate).getTime();
};

const isDateCoveredByAnyBudget = (date: Date, budgets: any[]) => {
  return budgets.some((budget) => isDateInsideRange(date, budget.startDate, budget.endDate));
};

const getRangeFromQuery = (rangeMode: string, year?: number, month?: number, startDate?: string, endDate?: string) => {
  if (rangeMode === 'custom' && startDate && endDate) {
    return {
      startDate: startOfDay(new Date(startDate)),
      endDate: endOfDay(new Date(endDate)),
    };
  }

  if (rangeMode === 'year' && year) {
    return {
      startDate: new Date(year, 0, 1),
      endDate: new Date(year, 11, 31, 23, 59, 59, 999),
    };
  }

  if (year && month) {
    return {
      startDate: new Date(year, month - 1, 1),
      endDate: new Date(year, month, 0, 23, 59, 59, 999),
    };
  }

  const now = new Date();
  return {
    startDate: new Date(now.getFullYear(), now.getMonth(), 1),
    endDate: new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999),
  };
};

const getTotalViewBuckets = (rangeMode: string, year: number, month: number, startDate?: string, endDate?: string) => {
  if (rangeMode === 'year') {
    return Array.from({ length: 5 }, (_, index) => {
      const bucketYear = year - 4 + index;
      return {
        label: String(bucketYear),
        startDate: new Date(bucketYear, 0, 1),
        endDate: new Date(bucketYear, 11, 31, 23, 59, 59, 999),
      };
    });
  }

  if (rangeMode === 'custom' && startDate && endDate) {
    const start = startOfDay(new Date(startDate));
    const end = endOfDay(new Date(endDate));
    return [{
      label: `${start.toLocaleDateString('vi-VN')} - ${end.toLocaleDateString('vi-VN')}`,
      startDate: start,
      endDate: end,
    }];
  }

  return Array.from({ length: month }, (_, index) => {
    const bucketMonth = index;
    return {
      label: `${bucketMonth + 1}/${year}`,
      startDate: new Date(year, bucketMonth, 1),
      endDate: new Date(year, bucketMonth + 1, 0, 23, 59, 59, 999),
    };
  });
};

const sumExpenseTransactions = async (
  userId: string,
  rangeStart: Date,
  rangeEnd: Date,
  categoryId?: string,
  budgetedOnly = false
) => {
  let allowedCategoryIds: string[] | undefined;
  if (budgetedOnly && !categoryId) {
    const budgetedCategories = await prisma.category.findMany({
      where: {
        userId,
        type: 'EXPENSE',
        budgets: { some: {} },
      },
      select: { id: true },
    });
    allowedCategoryIds = budgetedCategories.map((category) => category.id);
    if (allowedCategoryIds.length === 0) return 0;
  }

  const aggregate = await prisma.transaction.aggregate({
    where: {
      userId,
      type: 'EXPENSE',
      ...(categoryId ? { categoryId } : allowedCategoryIds ? { categoryId: { in: allowedCategoryIds } } : {}),
      transactionDate: {
        gte: rangeStart,
        lte: rangeEnd,
      },
    },
    _sum: { amount: true },
  });

  return aggregate._sum.amount || 0;
};

const sumUncoveredExpenseForBudgetedCategories = async (
  userId: string,
  rangeStart: Date,
  rangeEnd: Date,
  categoryId?: string
) => {
  const categories = await prisma.category.findMany({
    where: {
      userId,
      type: 'EXPENSE',
      ...(categoryId ? { id: categoryId } : {}),
      budgets: { some: {} },
    },
    include: { budgets: true },
  });

  let total = 0;
  for (const category of categories) {
    const transactions = await prisma.transaction.findMany({
      where: {
        userId,
        categoryId: category.id,
        type: 'EXPENSE',
        transactionDate: {
          gte: rangeStart,
          lte: rangeEnd,
        },
      },
      select: { amount: true, transactionDate: true },
    });

    total += transactions.reduce((sum, transaction) => {
      return isDateCoveredByAnyBudget(transaction.transactionDate, category.budgets)
        ? sum
        : sum + transaction.amount;
    }, 0);
  }

  return total;
};

const getUncoveredExpenseByBudgetedCategory = async (
  userId: string,
  rangeStart: Date,
  rangeEnd: Date,
  categoryId?: string
) => {
  const categories = await prisma.category.findMany({
    where: {
      userId,
      type: 'EXPENSE',
      ...(categoryId ? { id: categoryId } : {}),
      budgets: { some: {} },
    },
    include: { budgets: true },
  });

  const result: Record<string, number> = {};
  for (const category of categories) {
    const transactions = await prisma.transaction.findMany({
      where: {
        userId,
        categoryId: category.id,
        type: 'EXPENSE',
        transactionDate: {
          gte: rangeStart,
          lte: rangeEnd,
        },
      },
      select: { amount: true, transactionDate: true },
    });

    result[category.id] = transactions.reduce((sum, transaction) => {
      return isDateCoveredByAnyBudget(transaction.transactionDate, category.budgets)
        ? sum
        : sum + transaction.amount;
    }, 0);
  }

  return result;
};

const getBudgetWhere = (userId: string, rangeStart: Date, rangeEnd: Date, categoryId?: string) => ({
  userId,
  ...(categoryId ? { categoryId } : {}),
  startDate: { lte: rangeEnd },
  endDate: { gte: rangeStart },
});

const buildStats = async (
  userId: string,
  rangeStart: Date,
  rangeEnd: Date,
  totalLimit: number,
  totalSpent: number,
  categoryId?: string
) => {
  const expenseCategories = await prisma.category.findMany({
    where: {
      userId,
      type: 'EXPENSE',
      ...(categoryId ? { id: categoryId } : {}),
    },
    include: {
      budgets: {
        where: {
          startDate: { lte: rangeEnd },
          endDate: { gte: rangeStart },
        },
      },
    },
    orderBy: { name: 'asc' },
  });

  const budgetedCategories = expenseCategories.filter((category) => category.budgets.length > 0);
  const budgetedCategoryList = budgetedCategories.map((category) => ({
    id: category.id,
    name: category.name,
    color: category.color,
  }));
  const unbudgetedCategories = expenseCategories
    .filter((category) => category.budgets.length === 0)
    .map((category) => ({
      id: category.id,
      name: category.name,
      color: category.color,
    }));

  return {
    totalBudgetedCategories: budgetedCategories.length,
    totalLimit,
    totalSpent,
    usagePercent: totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0,
    budgetedCategories: budgetedCategoryList,
    unbudgetedCategoryCount: unbudgetedCategories.length,
    unbudgetedCategories,
  };
};

// GET /api/budgets/history
router.get('/history', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const viewMode = String(req.query.viewMode || 'category');
    const rangeMode = String(req.query.rangeMode || 'month');
    const year = req.query.year ? parseInt(String(req.query.year), 10) : undefined;
    const month = req.query.month ? parseInt(String(req.query.month), 10) : undefined;
    const startDate = req.query.startDate ? String(req.query.startDate) : undefined;
    const endDate = req.query.endDate ? String(req.query.endDate) : undefined;
    const categoryId = req.query.categoryId ? String(req.query.categoryId) : undefined;
    const now = new Date();
    const selectedYear = year || now.getFullYear();
    const selectedMonth = month || now.getMonth() + 1;

    const selectedRange = getRangeFromQuery(rangeMode, selectedYear, selectedMonth, startDate, endDate);
    const budgets = await prisma.budget.findMany({
      where: getBudgetWhere(userId, selectedRange.startDate, selectedRange.endDate, categoryId),
      include: { category: true },
      orderBy: [{ startDate: 'desc' }, { category: { name: 'asc' } }],
    });

    const items = await Promise.all(budgets.map(async (budget) => {
      const amountLimit = getProratedBudgetLimit(budget, selectedRange.startDate, selectedRange.endDate);
      const overlap = getOverlapRange(budget.startDate, budget.endDate, selectedRange.startDate, selectedRange.endDate);
      const amountSpent = overlap
        ? await sumExpenseTransactions(userId, overlap.startDate, overlap.endDate, budget.categoryId)
        : 0;

      return {
        id: budget.id,
        amountLimit,
        originalAmountLimit: budget.amountLimit,
        amountSpent,
        percentUsed: amountLimit > 0 ? Math.round((amountSpent / amountLimit) * 100) : 0,
        startDate: budget.startDate.toISOString().split('T')[0],
        endDate: budget.endDate.toISOString().split('T')[0],
        categoryId: budget.categoryId,
        category: {
          name: budget.category?.name || 'Unknown',
          color: budget.category?.color || '#64748B',
        },
      };
    }));

    let groups: any[] = [];

    if (viewMode === 'total') {
      const buckets = getTotalViewBuckets(rangeMode, selectedYear, selectedMonth, startDate, endDate);
      groups = await Promise.all(buckets.map(async (bucket) => {
        const bucketBudgets = await prisma.budget.findMany({
          where: getBudgetWhere(userId, bucket.startDate, bucket.endDate, categoryId),
          include: { category: true },
        });
        const totalLimit = bucketBudgets.reduce(
          (sum, budget) => sum + getProratedBudgetLimit(budget, bucket.startDate, bucket.endDate),
          0
        );
        const uncoveredExpense = await sumUncoveredExpenseForBudgetedCategories(
          userId,
          bucket.startDate,
          bucket.endDate,
          categoryId
        );
        const totalSpent = await sumExpenseTransactions(
          userId,
          bucket.startDate,
          bucket.endDate,
          categoryId,
          !categoryId
        );
        const effectiveLimit = totalLimit + uncoveredExpense;

        return {
          label: bucket.label,
          totalLimit: effectiveLimit,
          totalSpent,
          count: bucketBudgets.length,
          usagePercent: effectiveLimit > 0 ? Math.round((totalSpent / effectiveLimit) * 100) : 0,
        };
      }));
    } else {
      const categoryMap: Record<string, any> = {};
      for (const item of items) {
        const key = item.categoryId;
        if (!categoryMap[key]) {
          categoryMap[key] = {
            label: item.category.name,
            categoryId: item.categoryId,
            color: item.category.color,
            totalLimit: 0,
            totalSpent: 0,
            count: 0,
          };
        }

        categoryMap[key].totalLimit += item.amountLimit;
        categoryMap[key].count += 1;
      }

      const spentByCategory = await prisma.transaction.groupBy({
        by: ['categoryId'],
        where: {
          userId,
          type: 'EXPENSE',
          ...(categoryId ? { categoryId } : { categoryId: { not: null } }),
          transactionDate: {
            gte: selectedRange.startDate,
            lte: selectedRange.endDate,
          },
        },
        _sum: { amount: true },
      });

      const spentCategoryIds = spentByCategory
        .map((row) => row.categoryId)
        .filter((id): id is string => Boolean(id));
      const spentCategories = await prisma.category.findMany({
        where: { id: { in: spentCategoryIds }, userId },
      });
      const spentCategoryMap = spentCategories.reduce((acc: Record<string, any>, category) => {
        acc[category.id] = category;
        return acc;
      }, {});

      for (const row of spentByCategory) {
        if (!row.categoryId) continue;
        const category = spentCategoryMap[row.categoryId];
        if (!categoryMap[row.categoryId]) {
          categoryMap[row.categoryId] = {
            label: category?.name || 'Unknown',
            categoryId: row.categoryId,
            color: category?.color || '#64748B',
            totalLimit: 0,
            totalSpent: 0,
            count: 0,
          };
        }
        categoryMap[row.categoryId].totalSpent = row._sum.amount || 0;
      }

      const uncoveredByCategory = await getUncoveredExpenseByBudgetedCategory(
        userId,
        selectedRange.startDate,
        selectedRange.endDate,
        categoryId
      );
      for (const [uncoveredCategoryId, uncoveredExpense] of Object.entries(uncoveredByCategory)) {
        if (categoryMap[uncoveredCategoryId]) {
          categoryMap[uncoveredCategoryId].totalLimit += uncoveredExpense;
        }
      }

      groups = Object.values(categoryMap).map((group) => ({
        ...group,
        usagePercent: group.totalLimit > 0 ? Math.round((group.totalSpent / group.totalLimit) * 100) : 0,
      })).sort((a, b) => b.totalLimit - a.totalLimit);
    }

    const totalLimit = groups.reduce((sum, group) => sum + group.totalLimit, 0);
    const totalSpent = await sumExpenseTransactions(
      userId,
      selectedRange.startDate,
      selectedRange.endDate,
      categoryId,
      viewMode === 'total' && !categoryId
    );
    const statsLimit = viewMode === 'total'
      ? budgets.reduce(
        (sum, budget) => sum + getProratedBudgetLimit(budget, selectedRange.startDate, selectedRange.endDate),
        0
      ) + await sumUncoveredExpenseForBudgetedCategories(
        userId,
        selectedRange.startDate,
        selectedRange.endDate,
        categoryId
      )
      : totalLimit;
    const stats = await buildStats(
      userId,
      selectedRange.startDate,
      selectedRange.endDate,
      statsLimit,
      totalSpent,
      categoryId
    );

    return res.json({
      items,
      groups,
      stats,
      selected: {
        viewMode,
        rangeMode,
        year: selectedYear,
        month: selectedMonth,
        startDate: selectedRange.startDate.toISOString().split('T')[0],
        endDate: selectedRange.endDate.toISOString().split('T')[0],
        categoryId,
      }
    });
  } catch (error: any) {
    console.error('Error fetching budget history:', error);
    return res.status(500).json({ message: 'Error retrieving budget history.' });
  }
});

// GET /api/budgets
router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const budgets = await prisma.budget.findMany({
      where: { userId },
      include: {
        category: true,
      },
      orderBy: { startDate: 'desc' },
    });

    const data = await enrichBudgets(userId, budgets);
    return res.json(data);
  } catch (error: any) {
    console.error('Error fetching budgets:', error);
    return res.status(500).json({ message: 'Error retrieving budgets.' });
  }
});

// POST /api/budgets
router.post('/', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const { categoryId, amountLimit, startDate, endDate } = req.body;

    if (!categoryId || !amountLimit || !startDate || !endDate) {
      return res.status(400).json({ message: 'Category, Limit, Start Date, and End Date are required.' });
    }

    // Verify category ownership
    const category = await prisma.category.findFirst({ where: { id: categoryId, userId } });
    if (!category) return res.status(400).json({ message: 'Category not found.' });

    const budget = await prisma.budget.create({
      data: {
        categoryId,
        amountLimit: parseFloat(amountLimit),
        startDate: new Date(startDate),
        endDate: endOfDay(new Date(endDate)),
        userId,
      },
      include: {
        category: true,
      },
    });

    const enriched = await enrichBudgets(userId, [budget]);
    return res.status(201).json(enriched[0]);
  } catch (error: any) {
    console.error('Error creating budget:', error);
    return res.status(500).json({ message: 'Error creating budget.' });
  }
});

// PUT /api/budgets/:id
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const { id } = req.params;
    const { categoryId, amountLimit, startDate, endDate } = req.body;

    const existing = await prisma.budget.findFirst({ where: { id, userId } });
    if (!existing) {
      return res.status(404).json({ message: 'Budget not found.' });
    }

    if (categoryId) {
      const category = await prisma.category.findFirst({ where: { id: categoryId, userId } });
      if (!category) return res.status(400).json({ message: 'Category not found.' });
    }

    const updated = await prisma.budget.update({
      where: { id },
      data: {
        categoryId: categoryId !== undefined ? categoryId : existing.categoryId,
        amountLimit: amountLimit !== undefined ? parseFloat(amountLimit) : existing.amountLimit,
        startDate: startDate !== undefined ? new Date(startDate) : existing.startDate,
        endDate: endDate !== undefined ? endOfDay(new Date(endDate)) : existing.endDate,
      },
      include: {
        category: true,
      },
    });

    const enriched = await enrichBudgets(userId, [updated]);
    return res.json(enriched[0]);
  } catch (error: any) {
    console.error('Error updating budget:', error);
    return res.status(500).json({ message: 'Error updating budget.' });
  }
});

// DELETE /api/budgets/:id
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const { id } = req.params;

    const existing = await prisma.budget.findFirst({ where: { id, userId } });
    if (!existing) {
      return res.status(404).json({ message: 'Budget not found.' });
    }

    await prisma.budget.delete({ where: { id } });
    return res.json({ message: 'Budget deleted successfully.' });
  } catch (error: any) {
    console.error('Error deleting budget:', error);
    return res.status(500).json({ message: 'Error deleting budget.' });
  }
});

export default router;

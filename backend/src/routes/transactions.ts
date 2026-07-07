import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();
const prisma = new PrismaClient();

router.use(authenticateToken);

const validTransactionTypes = ['EXPENSE', 'INCOME', 'TRANSFER'] as const;
type TransactionType = typeof validTransactionTypes[number];

const isValidTransactionType = (type: string): type is TransactionType => {
  return validTransactionTypes.includes(type as TransactionType);
};

const getDisplayAccountName = (tx: any) => {
  if (tx.type === 'TRANSFER') {
    const fromName = tx.fromAccount?.name || 'Unknown';
    const toName = tx.toAccount?.name || 'Unknown';
    return `${fromName} -> ${toName}`;
  }

  return tx.account?.name || 'Unknown';
};

const mapTransaction = (tx: any) => ({
  id: tx.id,
  type: tx.type,
  amount: tx.amount,
  categoryId: tx.categoryId,
  categoryName: tx.type === 'TRANSFER' ? 'Chuyển khoản nội bộ' : tx.category?.name || 'Unknown',
  categoryColor: tx.type === 'TRANSFER' ? '#64748B' : tx.category?.color || '#000000',
  accountId: tx.accountId,
  accountName: getDisplayAccountName(tx),
  fromAccountId: tx.fromAccountId,
  fromAccountName: tx.fromAccount?.name || null,
  toAccountId: tx.toAccountId,
  toAccountName: tx.toAccount?.name || null,
  transactionDate: tx.transactionDate instanceof Date ? tx.transactionDate.toISOString() : new Date(tx.transactionDate).toISOString(),
  description: tx.description,
});

const transactionInclude = {
  category: true,
  account: true,
  fromAccount: true,
  toAccount: true,
} as any;

const getAccount = async (userId: string, accountId: string) => {
  return prisma.account.findFirst({ where: { id: accountId, userId } });
};

const revertBalanceEffect = async (txClient: any, transaction: any) => {
  if (transaction.type === 'TRANSFER') {
    if (transaction.fromAccountId) {
      await txClient.account.update({
        where: { id: transaction.fromAccountId },
        data: { balance: { increment: transaction.amount } },
      });
    }

    if (transaction.toAccountId) {
      await txClient.account.update({
        where: { id: transaction.toAccountId },
        data: { balance: { decrement: transaction.amount } },
      });
    }

    return;
  }

  if (!transaction.accountId) return;

  const adjustment = transaction.type === 'INCOME' ? -transaction.amount : transaction.amount;
  await txClient.account.update({
    where: { id: transaction.accountId },
    data: { balance: { increment: adjustment } },
  });
};

const applyBalanceEffect = async (txClient: any, transaction: any) => {
  if (transaction.type === 'TRANSFER') {
    await txClient.account.update({
      where: { id: transaction.fromAccountId },
      data: { balance: { decrement: transaction.amount } },
    });

    await txClient.account.update({
      where: { id: transaction.toAccountId },
      data: { balance: { increment: transaction.amount } },
    });

    return;
  }

  const adjustment = transaction.type === 'INCOME' ? transaction.amount : -transaction.amount;
  await txClient.account.update({
    where: { id: transaction.accountId },
    data: { balance: { increment: adjustment } },
  });
};

const validateTransactionPayload = async (userId: string, body: any, existing?: any) => {
  const type = String(body.type ?? existing?.type ?? '');
  if (!isValidTransactionType(type)) {
    return { error: 'Transaction type must be EXPENSE, INCOME, or TRANSFER.' };
  }

  const amount = body.amount !== undefined ? parseFloat(body.amount) : existing?.amount;
  if (!Number.isFinite(amount) || amount <= 0) {
    return { error: 'Amount must be greater than zero.' };
  }

  const description = body.description !== undefined ? String(body.description).trim() : existing?.description;
  const transactionDate = body.transactionDate !== undefined ? new Date(body.transactionDate) : existing?.transactionDate;
  if (!description || !transactionDate || Number.isNaN(new Date(transactionDate).getTime())) {
    return { error: 'Description and transaction date are required.' };
  }

  if (type === 'TRANSFER') {
    const fromAccountId = body.fromAccountId !== undefined ? String(body.fromAccountId) : existing?.fromAccountId;
    const toAccountId = body.toAccountId !== undefined ? String(body.toAccountId) : existing?.toAccountId;

    if (!fromAccountId || !toAccountId) {
      return { error: 'Source and destination accounts are required for transfers.' };
    }

    if (fromAccountId === toAccountId) {
      return { error: 'Source and destination accounts must be different.' };
    }

    const [fromAccount, toAccount] = await Promise.all([
      getAccount(userId, fromAccountId),
      getAccount(userId, toAccountId),
    ]);

    if (!fromAccount || !toAccount) {
      return { error: 'Transfer accounts not found.' };
    }

    const availableBalance = existing?.type === 'TRANSFER' && existing.fromAccountId === fromAccountId
      ? fromAccount.balance + existing.amount
      : fromAccount.balance;

    if (availableBalance < amount) {
      return { error: `Tài khoản nguồn ${fromAccount.name} không đủ số dư.` };
    }

    return {
      data: {
        type,
        amount,
        description,
        transactionDate: new Date(transactionDate),
        accountId: null,
        categoryId: null,
        fromAccountId,
        toAccountId,
      },
    };
  }

  const accountId = body.accountId !== undefined ? String(body.accountId) : existing?.accountId;
  const categoryId = body.categoryId !== undefined ? String(body.categoryId) : existing?.categoryId;

  if (!accountId || !categoryId) {
    return { error: 'Account and category are required for income/expense transactions.' };
  }

  const [account, category] = await Promise.all([
    getAccount(userId, accountId),
    prisma.category.findFirst({ where: { id: categoryId, userId } }),
  ]);

  if (!account) return { error: 'Account not found.' };
  if (!category) return { error: 'Category not found.' };
  if (category.type !== type) return { error: 'Category type does not match transaction type.' };

  const availableBalance = existing?.type === 'EXPENSE' && existing.accountId === accountId
    ? account.balance + existing.amount
    : account.balance;

  if (type === 'EXPENSE' && availableBalance < amount) {
    return { error: `Tài khoản ${account.name} không đủ số dư.` };
  }

  return {
    data: {
      type,
      amount,
      description,
      transactionDate: new Date(transactionDate),
      accountId,
      categoryId,
      fromAccountId: null,
      toAccountId: null,
    },
  };
};

// GET /api/transactions
router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const { searchTerm, type, categoryId, accountId, startDate, endDate, page, limit } = req.query;

    const where: any = { userId };

    if (searchTerm) {
      where.description = { contains: String(searchTerm) };
    }
    if (type && type !== 'ALL') {
      where.type = String(type);
    }
    if (categoryId) {
      where.categoryId = String(categoryId);
    }
    if (accountId) {
      const selectedAccountId = String(accountId);
      where.OR = [
        { accountId: selectedAccountId },
        { fromAccountId: selectedAccountId },
        { toAccountId: selectedAccountId },
      ];
    }
    if (startDate || endDate) {
      where.transactionDate = {};
      if (startDate) {
        where.transactionDate.gte = new Date(String(startDate));
      }
      if (endDate) {
        const parsedEndDate = new Date(String(endDate));
        parsedEndDate.setHours(23, 59, 59, 999);
        where.transactionDate.lte = parsedEndDate;
      }
    }

    const currentPage = parseInt(String(page || 1), 10) || 1;
    const currentLimit = parseInt(String(limit || 10), 10) || 10;
    const skip = (currentPage - 1) * currentLimit;

    const total = await prisma.transaction.count({ where });

    const transactions = await prisma.transaction.findMany({
      where,
      include: transactionInclude,
      orderBy: { transactionDate: 'desc' },
      skip,
      take: currentLimit,
    });

    return res.json({
      total,
      page: currentPage,
      limit: currentLimit,
      totalPages: Math.ceil(total / currentLimit),
      data: transactions.map(mapTransaction),
    });
  } catch (error: any) {
    console.error('Error fetching transactions:', error);
    return res.status(500).json({ message: 'Error retrieving transactions.' });
  }
});

// POST /api/transactions
router.post('/', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const validated = await validateTransactionPayload(userId, req.body);

    if ('error' in validated) {
      return res.status(400).json({ message: validated.error });
    }

    const result = await prisma.$transaction(async (tx) => {
      const transaction = await tx.transaction.create({
        data: {
          ...validated.data,
          userId,
        } as any,
        include: transactionInclude,
      });

      await applyBalanceEffect(tx, transaction);

      return transaction;
    });

    return res.status(201).json(mapTransaction(result));
  } catch (error: any) {
    console.error('Error creating transaction:', error);
    return res.status(500).json({ message: 'Error creating transaction.' });
  }
});

// PUT /api/transactions/:id
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const { id } = req.params;

    const existing = await prisma.transaction.findFirst({ where: { id, userId } });
    if (!existing) {
      return res.status(404).json({ message: 'Transaction not found.' });
    }

    const validated = await validateTransactionPayload(userId, req.body, existing);
    if ('error' in validated) {
      return res.status(400).json({ message: validated.error });
    }

    const result = await prisma.$transaction(async (tx) => {
      await revertBalanceEffect(tx, existing);

      const updated = await tx.transaction.update({
        where: { id },
        data: validated.data as any,
        include: transactionInclude,
      });

      await applyBalanceEffect(tx, updated);

      return updated;
    });

    return res.json(mapTransaction(result));
  } catch (error: any) {
    console.error('Error updating transaction:', error);
    return res.status(500).json({ message: 'Error updating transaction.' });
  }
});

// DELETE /api/transactions/:id
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const { id } = req.params;

    const existing = await prisma.transaction.findFirst({ where: { id, userId } });
    if (!existing) {
      return res.status(404).json({ message: 'Transaction not found.' });
    }

    await prisma.$transaction(async (tx) => {
      await revertBalanceEffect(tx, existing);
      await tx.transaction.delete({ where: { id } });
    });

    return res.json({ message: 'Transaction deleted successfully.' });
  } catch (error: any) {
    console.error('Error deleting transaction:', error);
    return res.status(500).json({ message: 'Error deleting transaction.' });
  }
});

export default router;

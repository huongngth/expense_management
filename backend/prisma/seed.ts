import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const userId = 'u1';

const categoriesData = [
  { id: 'c1', name: 'Ăn uống', type: 'EXPENSE', icon: 'utensils', color: '#F59E0B' },
  { id: 'c2', name: 'Di chuyển', type: 'EXPENSE', icon: 'car', color: '#3B82F6' },
  { id: 'c3', name: 'Mua sắm', type: 'EXPENSE', icon: 'shopping-bag', color: '#EC4899' },
  { id: 'c4', name: 'Hóa đơn & Tiện ích', type: 'EXPENSE', icon: 'zap', color: '#8B5CF6' },
  { id: 'c5', name: 'Lương', type: 'INCOME', icon: 'briefcase', color: '#10B981' },
  { id: 'c6', name: 'Thưởng', type: 'INCOME', icon: 'gift', color: '#14B8A6' },
] as const;

const accountsData = [
  { id: 'a1', name: 'Vietcombank', type: 'BANK', balance: 18450000, currency: 'VND' },
  { id: 'a2', name: 'Momo', type: 'EWALLET', balance: 2350000, currency: 'VND' },
  { id: 'a3', name: 'Tiền mặt', type: 'CASH', balance: 1250000, currency: 'VND' },
] as const;

const budgetsData = [
  {
    id: 'b1',
    categoryId: 'c1',
    amountLimit: 5000000,
    startDate: new Date('2026-07-01T00:00:00.000Z'),
    endDate: new Date('2026-07-31T23:59:59.999Z'),
  },
  {
    id: 'b2',
    categoryId: 'c2',
    amountLimit: 1800000,
    startDate: new Date('2026-07-01T00:00:00.000Z'),
    endDate: new Date('2026-07-31T23:59:59.999Z'),
  },
  {
    id: 'b3',
    categoryId: 'c3',
    amountLimit: 3000000,
    startDate: new Date('2026-07-01T00:00:00.000Z'),
    endDate: new Date('2026-07-31T23:59:59.999Z'),
  },
  {
    id: 'b4',
    categoryId: 'c4',
    amountLimit: 2200000,
    startDate: new Date('2026-07-01T00:00:00.000Z'),
    endDate: new Date('2026-07-31T23:59:59.999Z'),
  },
] as const;

const transactionsData = [
  {
    id: 't-jul-001',
    type: 'INCOME',
    amount: 18000000,
    description: 'Nhận lương tháng 7',
    transactionDate: new Date('2026-07-01T02:30:00.000Z'),
    accountId: 'a1',
    categoryId: 'c5',
  },
  {
    id: 't-jul-002',
    type: 'EXPENSE',
    amount: 850000,
    description: 'Mua thực phẩm đầu tháng',
    transactionDate: new Date('2026-07-01T11:15:00.000Z'),
    accountId: 'a3',
    categoryId: 'c1',
  },
  {
    id: 't-jul-003',
    type: 'EXPENSE',
    amount: 320000,
    description: 'Đổ xăng xe máy',
    transactionDate: new Date('2026-07-01T12:45:00.000Z'),
    accountId: 'a3',
    categoryId: 'c2',
  },
  {
    id: 't-jul-004',
    type: 'EXPENSE',
    amount: 1250000,
    description: 'Hóa đơn tiền điện',
    transactionDate: new Date('2026-07-02T03:05:00.000Z'),
    accountId: 'a1',
    categoryId: 'c4',
  },
  {
    id: 't-jul-005',
    type: 'EXPENSE',
    amount: 780000,
    description: 'Áo sơ mi công sở',
    transactionDate: new Date('2026-07-02T13:20:00.000Z'),
    accountId: 'a1',
    categoryId: 'c3',
  },
  {
    id: 't-jul-006',
    type: 'EXPENSE',
    amount: 145000,
    description: 'Cà phê và ăn sáng',
    transactionDate: new Date('2026-07-03T01:10:00.000Z'),
    accountId: 'a2',
    categoryId: 'c1',
  },
  {
    id: 't-jul-007',
    type: 'EXPENSE',
    amount: 960000,
    description: 'Gói cước Internet',
    transactionDate: new Date('2026-07-03T08:00:00.000Z'),
    accountId: 'a1',
    categoryId: 'c4',
  },
  {
    id: 't-jul-008',
    type: 'INCOME',
    amount: 3500000,
    description: 'Thanh toán dự án ngoài',
    transactionDate: new Date('2026-07-03T10:30:00.000Z'),
    accountId: 'a1',
    categoryId: 'c5',
  },
  {
    id: 't-jul-009',
    type: 'EXPENSE',
    amount: 260000,
    description: 'Xe Grab đi gặp khách hàng',
    transactionDate: new Date('2026-07-04T02:40:00.000Z'),
    accountId: 'a2',
    categoryId: 'c2',
  },
  {
    id: 't-jul-010',
    type: 'EXPENSE',
    amount: 420000,
    description: 'Ăn tối gia đình',
    transactionDate: new Date('2026-07-04T12:05:00.000Z'),
    accountId: 'a3',
    categoryId: 'c1',
  },
  {
    id: 't-jul-011',
    type: 'EXPENSE',
    amount: 1150000,
    description: 'Giày thể thao mới',
    transactionDate: new Date('2026-07-04T14:25:00.000Z'),
    accountId: 'a1',
    categoryId: 'c3',
  },
  {
    id: 't-jul-012',
    type: 'EXPENSE',
    amount: 75000,
    description: 'Gửi xe ở trung tâm',
    transactionDate: new Date('2026-07-05T01:00:00.000Z'),
    accountId: 'a3',
    categoryId: 'c2',
  },
  {
    id: 't-jul-013',
    type: 'EXPENSE',
    amount: 210000,
    description: 'Ăn trưa văn phòng',
    transactionDate: new Date('2026-07-05T05:20:00.000Z'),
    accountId: 'a2',
    categoryId: 'c1',
  },
  {
    id: 't-jul-014',
    type: 'INCOME',
    amount: 2000000,
    description: 'Thưởng hoàn thành KPI',
    transactionDate: new Date('2026-07-05T07:45:00.000Z'),
    accountId: 'a1',
    categoryId: 'c6',
  },
  {
    id: 't-jul-015',
    type: 'EXPENSE',
    amount: 390000,
    description: 'Mua sách và đồ dùng',
    transactionDate: new Date('2026-07-05T09:30:00.000Z'),
    accountId: 'a2',
    categoryId: 'c3',
  },
  {
    id: 't-jul-016',
    type: 'TRANSFER',
    amount: 2000000,
    description: 'Rút tiền từ ngân hàng sang ví tiền mặt',
    transactionDate: new Date('2026-07-06T03:00:00.000Z'),
    fromAccountId: 'a1',
    toAccountId: 'a3',
  },
] as const;

async function main() {
  console.log('Clearing database...');
  await prisma.transaction.deleteMany();
  await prisma.budget.deleteMany();
  await prisma.category.deleteMany();
  await prisma.account.deleteMany();
  await prisma.user.deleteMany();

  console.log('Seeding July 2026 mock database...');

  const passwordHash = await bcrypt.hash('password123', 10);

  const user = await prisma.user.create({
    data: {
      id: userId,
      fullName: 'Nguyễn Văn A',
      email: 'a@example.com',
      phone: '0912345678',
      avatarUrl: 'https://i.pravatar.cc/150?u=a042581f4e29026024d',
      password: passwordHash,
    },
  });

  for (const category of categoriesData) {
    await prisma.category.create({
      data: {
        ...category,
        userId: user.id,
      },
    });
  }

  for (const account of accountsData) {
    await prisma.account.create({
      data: {
        ...account,
        userId: user.id,
      },
    });
  }

  for (const budget of budgetsData) {
    await prisma.budget.create({
      data: {
        ...budget,
        userId: user.id,
      },
    });
  }

  for (const transaction of transactionsData) {
    await prisma.transaction.create({
      data: {
        ...transaction,
        userId: user.id,
      },
    });
  }

  console.log(`Created default user: ${user.email}`);
  console.log(`Created ${categoriesData.length} categories`);
  console.log(`Created ${accountsData.length} accounts`);
  console.log(`Created ${budgetsData.length} July budgets`);
  console.log(`Created ${transactionsData.length} July transactions`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const usersData = [
  {
    id: 'u1',
    fullName: 'Nguyễn Văn A',
    email: 'a@example.com',
    phone: '0912345678',
    avatarUrl: 'https://i.pravatar.cc/150?u=a042581f4e29026024d',
  },
] as const;

const accountsData = [
  { id: 'a1', name: 'Vietcombank', type: 'BANK', balance: 5950000, currency: 'VND', userId: 'u1' },
  { id: 'a3', name: 'Tiền mặt', type: 'CASH', balance: 3570000, currency: 'VND', userId: 'u1' },
  {
    id: '2412cefd-a403-437d-98aa-4619f034035e',
    name: 'MBBank',
    type: 'BANK',
    balance: 12700000,
    currency: 'VND',
    userId: 'u1',
  },
] as const;

const categoriesData = [
  { id: 'c1', name: 'Ăn uống', type: 'EXPENSE', icon: 'utensils', color: '#F59E0B', userId: 'u1' },
  { id: 'c2', name: 'Di chuyển', type: 'EXPENSE', icon: 'car', color: '#3B82F6', userId: 'u1' },
  { id: 'c3', name: 'Mua sắm', type: 'EXPENSE', icon: 'shopping-bag', color: '#10B981', userId: 'u1' },
  { id: 'c4', name: 'Chi phí cố định', type: 'EXPENSE', icon: 'receipt', color: '#64748B', userId: 'u1' },
  { id: 'c5', name: 'Lương', type: 'INCOME', icon: 'briefcase', color: '#10B981', userId: 'u1' },
  { id: 'c6', name: 'Thưởng', type: 'INCOME', icon: 'gift', color: '#14B8A6', userId: 'u1' },
  {
    id: '925e3c08-266b-4887-9c6a-18bfbce3681a',
    name: 'Y tế',
    type: 'EXPENSE',
    icon: 'heart-pulse',
    color: '#EF4444',
    userId: 'u1',
  },
  {
    id: '25651e4f-eca9-4705-b43e-cc859171e8d7',
    name: 'Du lịch',
    type: 'EXPENSE',
    icon: 'plane',
    color: '#EC4899',
    userId: 'u1',
  },
] as const;

const budgetsData = [
  {
    id: 'b3',
    categoryId: 'c3',
    amountLimit: 3000000,
    startDate: new Date('2026-07-01T00:00:00.000Z'),
    endDate: new Date('2026-07-31T16:59:59.999Z'),
    userId: 'u1',
  },
  {
    id: '5962e639-9ca0-47d5-8fb5-0bfc01979b35',
    categoryId: '25651e4f-eca9-4705-b43e-cc859171e8d7',
    amountLimit: 10000000,
    startDate: new Date('2026-04-01T00:00:00.000Z'),
    endDate: new Date('2026-07-31T16:59:59.999Z'),
    userId: 'u1',
  },
  {
    id: '4c85c6a9-2d2e-41da-be5a-93f983358e3c',
    categoryId: 'c3',
    amountLimit: 3000000,
    startDate: new Date('2026-04-01T00:00:00.000Z'),
    endDate: new Date('2026-04-30T16:59:59.999Z'),
    userId: 'u1',
  },
  {
    id: '0e5ebcfb-4f45-449f-bfdb-d1931f2c1db9',
    categoryId: 'c3',
    amountLimit: 3000000,
    startDate: new Date('2026-05-01T00:00:00.000Z'),
    endDate: new Date('2026-05-31T16:59:59.999Z'),
    userId: 'u1',
  },
  {
    id: 'b5a9150e-d3c5-46a4-a63e-39cdcf011ccd',
    categoryId: 'c3',
    amountLimit: 3000000,
    startDate: new Date('2026-06-01T00:00:00.000Z'),
    endDate: new Date('2026-06-30T16:59:59.999Z'),
    userId: 'u1',
  },
  {
    id: 'bc71f81a-4f40-4bab-b5c9-963a5a32426b',
    categoryId: 'c2',
    amountLimit: 1000000,
    startDate: new Date('2026-04-01T00:00:00.000Z'),
    endDate: new Date('2026-04-30T16:59:59.999Z'),
    userId: 'u1',
  },
  {
    id: '9ed11b0e-2825-4556-a96b-d9fbbf418086',
    categoryId: 'c2',
    amountLimit: 1000000,
    startDate: new Date('2026-05-01T00:00:00.000Z'),
    endDate: new Date('2026-05-31T16:59:59.999Z'),
    userId: 'u1',
  },
  {
    id: '38b22865-aadd-4246-a23a-452d70cddc8b',
    categoryId: 'c2',
    amountLimit: 1000000,
    startDate: new Date('2026-06-01T00:00:00.000Z'),
    endDate: new Date('2026-06-30T16:59:59.999Z'),
    userId: 'u1',
  },
  {
    id: '67cbde19-c8e5-4595-944c-8c57554565bc',
    categoryId: 'c2',
    amountLimit: 1000000,
    startDate: new Date('2026-07-01T00:00:00.000Z'),
    endDate: new Date('2026-07-31T16:59:59.999Z'),
    userId: 'u1',
  },
  {
    id: '1caa5a20-b295-4375-9b6a-6475f1628491',
    categoryId: 'c1',
    amountLimit: 3000000,
    startDate: new Date('2026-04-01T00:00:00.000Z'),
    endDate: new Date('2026-04-30T16:59:59.999Z'),
    userId: 'u1',
  },
  {
    id: '5423c3db-c1a0-423a-9fda-702e416b720d',
    categoryId: 'c1',
    amountLimit: 3000000,
    startDate: new Date('2026-05-01T00:00:00.000Z'),
    endDate: new Date('2026-05-31T16:59:59.999Z'),
    userId: 'u1',
  },
  {
    id: '5a829917-e7d7-4956-9df4-32ba20115a65',
    categoryId: 'c1',
    amountLimit: 3000000,
    startDate: new Date('2026-06-01T00:00:00.000Z'),
    endDate: new Date('2026-06-30T16:59:59.999Z'),
    userId: 'u1',
  },
  {
    id: 'e9356bd0-812d-4222-a908-a2379aa83d70',
    categoryId: 'c1',
    amountLimit: 3000000,
    startDate: new Date('2026-07-01T00:00:00.000Z'),
    endDate: new Date('2026-07-31T16:59:59.999Z'),
    userId: 'u1',
  },
] as const;

const transactionsData = [
  {
    id: '7b61acfc-3611-4398-9c83-178388913715',
    type: 'EXPENSE',
    amount: 2000000,
    description: 'Điện nước th4',
    transactionDate: new Date('2026-04-07T00:00:00.000Z'),
    accountId: '2412cefd-a403-437d-98aa-4619f034035e',
    categoryId: 'c4',
  },
  {
    id: '414554f0-a1f2-4855-9272-88f0aff72f0f',
    type: 'EXPENSE',
    amount: 1000000,
    description: 'grab tháng 4',
    transactionDate: new Date('2026-04-07T00:00:00.000Z'),
    accountId: '2412cefd-a403-437d-98aa-4619f034035e',
    categoryId: 'c2',
  },
  {
    id: 'ac1a1baa-bdce-45d2-bbe8-d7c2c42056ac',
    type: 'EXPENSE',
    amount: 4000000,
    description: 'Mua sắm th4',
    transactionDate: new Date('2026-04-25T00:00:00.000Z'),
    accountId: '2412cefd-a403-437d-98aa-4619f034035e',
    categoryId: 'c3',
  },
  {
    id: '5c120fa1-63b7-4073-a04f-4e72caf6445b',
    type: 'INCOME',
    amount: 14000000,
    description: 'Lương tháng 4',
    transactionDate: new Date('2026-04-26T00:00:00.000Z'),
    accountId: '2412cefd-a403-437d-98aa-4619f034035e',
    categoryId: 'c5',
  },
  {
    id: '585f1dd3-f9bf-402f-96f9-7d09a055c250',
    type: 'INCOME',
    amount: 2000000,
    description: 'Thưởng tháng 4',
    transactionDate: new Date('2026-04-26T00:00:00.000Z'),
    accountId: '2412cefd-a403-437d-98aa-4619f034035e',
    categoryId: 'c6',
  },
  {
    id: 'b4a70f04-fa6d-4303-bec3-57515fc0622f',
    type: 'EXPENSE',
    amount: 1000000,
    description: 'Thuốc tháng 4',
    transactionDate: new Date('2026-04-27T00:00:00.000Z'),
    accountId: '2412cefd-a403-437d-98aa-4619f034035e',
    categoryId: '925e3c08-266b-4887-9c6a-18bfbce3681a',
  },
  {
    id: 'e6f126fe-a014-4866-a582-0bce94c52ff1',
    type: 'EXPENSE',
    amount: 3000000,
    description: 'Ăn uống th4',
    transactionDate: new Date('2026-04-29T00:00:00.000Z'),
    accountId: '2412cefd-a403-437d-98aa-4619f034035e',
    categoryId: 'c1',
  },
  {
    id: 'cce3b043-1c8f-4507-b0f0-9a694f3d142c',
    type: 'EXPENSE',
    amount: 850000,
    description: 'đi tàu tháng 5',
    transactionDate: new Date('2026-05-07T00:00:00.000Z'),
    accountId: '2412cefd-a403-437d-98aa-4619f034035e',
    categoryId: 'c2',
  },
  {
    id: '2fabb90b-4f8f-4efa-aae3-f19c244f543e',
    type: 'EXPENSE',
    amount: 1500000,
    description: 'Điện nước tháng 05',
    transactionDate: new Date('2026-05-21T00:00:00.000Z'),
    accountId: '2412cefd-a403-437d-98aa-4619f034035e',
    categoryId: 'c4',
  },
  {
    id: 'ffad1af3-64a3-4a10-890d-4ff38623ccdd',
    type: 'EXPENSE',
    amount: 3000000,
    description: 'mua sắm tháng 05',
    transactionDate: new Date('2026-05-25T00:00:00.000Z'),
    accountId: '2412cefd-a403-437d-98aa-4619f034035e',
    categoryId: 'c3',
  },
  {
    id: '85572f44-0ac6-48e4-bdd1-37047b1dd952',
    type: 'INCOME',
    amount: 14000000,
    description: 'Lương tháng 5',
    transactionDate: new Date('2026-05-26T00:00:00.000Z'),
    accountId: '2412cefd-a403-437d-98aa-4619f034035e',
    categoryId: 'c5',
  },
  {
    id: '41807bf4-226f-4ab8-92ab-f733ed9f5d8c',
    type: 'INCOME',
    amount: 1500000,
    description: 'Thưởng tháng 5',
    transactionDate: new Date('2026-05-26T00:00:00.000Z'),
    accountId: '2412cefd-a403-437d-98aa-4619f034035e',
    categoryId: 'c6',
  },
  {
    id: '95c780b0-c9ee-4548-aa9b-cde60a00b10c',
    type: 'EXPENSE',
    amount: 1500000,
    description: 'mua thuốc tháng 05',
    transactionDate: new Date('2026-05-26T00:00:00.000Z'),
    accountId: '2412cefd-a403-437d-98aa-4619f034035e',
    categoryId: '925e3c08-266b-4887-9c6a-18bfbce3681a',
  },
  {
    id: '6fb837bc-c053-4c55-91d2-c15371bb59cd',
    type: 'EXPENSE',
    amount: 3100000,
    description: 'ăn uống tháng 5',
    transactionDate: new Date('2026-05-28T00:00:00.000Z'),
    accountId: '2412cefd-a403-437d-98aa-4619f034035e',
    categoryId: 'c1',
  },
  {
    id: '3b4df2db-8648-4b32-88b4-bb30f47dbc62',
    type: 'EXPENSE',
    amount: 2000000,
    description: 'mua thuốc th06',
    transactionDate: new Date('2026-06-07T00:00:00.000Z'),
    accountId: '2412cefd-a403-437d-98aa-4619f034035e',
    categoryId: '925e3c08-266b-4887-9c6a-18bfbce3681a',
  },
  {
    id: '8a7dc01a-2b18-409e-a976-4f83788b0259',
    type: 'TRANSFER',
    amount: 2000000,
    description: 'rút tiền mặt tháng 6',
    transactionDate: new Date('2026-06-07T00:00:00.000Z'),
    fromAccountId: '2412cefd-a403-437d-98aa-4619f034035e',
    toAccountId: 'a3',
  },
  {
    id: 'dbcf8129-3d63-4bbd-a344-60141d69c84b',
    type: 'EXPENSE',
    amount: 950000,
    description: 'grab tháng 6',
    transactionDate: new Date('2026-06-07T00:00:00.000Z'),
    accountId: '2412cefd-a403-437d-98aa-4619f034035e',
    categoryId: 'c2',
  },
  {
    id: '84b96517-9b19-4c8b-b092-822d17b2e4d9',
    type: 'EXPENSE',
    amount: 4000000,
    description: 'mua sắm tháng 06',
    transactionDate: new Date('2026-06-22T00:00:00.000Z'),
    accountId: '2412cefd-a403-437d-98aa-4619f034035e',
    categoryId: 'c3',
  },
  {
    id: '5cd61a28-8987-495d-999d-78cc3a1cde6f',
    type: 'INCOME',
    amount: 15000000,
    description: 'Lương tháng 6',
    transactionDate: new Date('2026-06-26T00:00:00.000Z'),
    accountId: '2412cefd-a403-437d-98aa-4619f034035e',
    categoryId: 'c5',
  },
  {
    id: 'd6e00454-5a0e-4332-8019-6cdfedb89635',
    type: 'INCOME',
    amount: 3000000,
    description: 'thưởng tháng 6',
    transactionDate: new Date('2026-06-26T00:00:00.000Z'),
    accountId: '2412cefd-a403-437d-98aa-4619f034035e',
    categoryId: 'c6',
  },
  {
    id: '5ad72efd-a99c-4c79-b231-c4e72707fb81',
    type: 'EXPENSE',
    amount: 1800000,
    description: 'Điện nước',
    transactionDate: new Date('2026-06-27T00:00:00.000Z'),
    accountId: '2412cefd-a403-437d-98aa-4619f034035e',
    categoryId: 'c4',
  },
  {
    id: '5021aa0f-b680-4b89-b41a-900197b855ff',
    type: 'EXPENSE',
    amount: 3600000,
    description: 'ăn uống tháng 06',
    transactionDate: new Date('2026-06-28T00:00:00.000Z'),
    accountId: '2412cefd-a403-437d-98aa-4619f034035e',
    categoryId: 'c1',
  },
  {
    id: '282d728c-a044-4cb7-9b84-2a54ebf49167',
    type: 'EXPENSE',
    amount: 700000,
    description: 'Mua thuốc tháng 07',
    transactionDate: new Date('2026-07-01T00:00:00.000Z'),
    accountId: '2412cefd-a403-437d-98aa-4619f034035e',
    categoryId: '925e3c08-266b-4887-9c6a-18bfbce3681a',
  },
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
    id: '55dabd35-dc5f-43a6-aaba-bc89fad68d58',
    type: 'EXPENSE',
    amount: 3000000,
    description: 'mua nội thất th7',
    transactionDate: new Date('2026-07-02T00:00:00.000Z'),
    accountId: 'a1',
    categoryId: 'c3',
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
    id: '8af48cad-b003-4ce2-9673-0382faad88f0',
    type: 'EXPENSE',
    amount: 9500000,
    description: 'Du lịch tháng 7',
    transactionDate: new Date('2026-07-03T00:00:00.000Z'),
    accountId: 'a1',
    categoryId: '25651e4f-eca9-4705-b43e-cc859171e8d7',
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
    id: 't-jul-014',
    type: 'INCOME',
    amount: 2000000,
    description: 'Thưởng hoàn thành KPI',
    transactionDate: new Date('2026-07-05T07:45:00.000Z'),
    accountId: 'a1',
    categoryId: 'c6',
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
  {
    id: '22999a83-6bfb-4cd7-a16c-021ea7834d9a',
    type: 'EXPENSE',
    amount: 800000,
    description: 'grab tháng 7',
    transactionDate: new Date('2026-07-07T00:00:00.000Z'),
    accountId: '2412cefd-a403-437d-98aa-4619f034035e',
    categoryId: 'c2',
  },
] as const;

async function main() {
  console.log('Clearing database...');
  await prisma.transaction.deleteMany();
  await prisma.budget.deleteMany();
  await prisma.category.deleteMany();
  await prisma.account.deleteMany();
  await prisma.user.deleteMany();

  console.log('Seeding current localhost data...');

  const passwordHash = await bcrypt.hash('password123', 10);

  for (const user of usersData) {
    await prisma.user.create({
      data: {
        ...user,
        password: passwordHash,
      },
    });
  }

  for (const account of accountsData) {
    await prisma.account.create({ data: account });
  }

  for (const category of categoriesData) {
    await prisma.category.create({ data: category });
  }

  for (const budget of budgetsData) {
    await prisma.budget.create({ data: budget });
  }

  for (const transaction of transactionsData) {
    await prisma.transaction.create({
      data: {
        ...transaction,
        userId: 'u1',
      },
    });
  }

  console.log(`Created ${usersData.length} user`);
  console.log(`Created ${accountsData.length} accounts`);
  console.log(`Created ${categoriesData.length} categories`);
  console.log(`Created ${budgetsData.length} budgets`);
  console.log(`Created ${transactionsData.length} transactions`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

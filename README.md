# FinTrack - Personal Expense Management System

FinTrack is a premium personal expense management platform that enables users to gain total control over their finances, organize category expenditures, oversee wallets and bank assets and set monthly budgets.

---

## Architecture Overview

The system is structured as a decoupled monorepo:

* **`frontend/`**: Built with **React**, **TypeScript**, **Vite**, and **TailwindCSS**. Visual analytics are rendered dynamically using **Recharts** and styled with a sleek, Harmonious Dark/Navy palette.
* **`backend/`**: Built with **Node.js (Express)**, **TypeScript**, and **Prisma ORM** connecting to a local **SQLite** database.

---

## Product Features

1. **Dynamic Dashboard Analytics**: Visualizes income vs. expense trends over the last 6 months and renders donut-chart distributions of expense categories.
2. **Asset & Liability Tracking**: Manages wallets, credit cards, bank accounts, and cash balances with real-time assets vs. liabilities net worth calculation.
3. **Atomic Balance Adjustments**: Enforces transaction safety; adding, editing, or deleting transactions automatically updates the corresponding account balance.
4. **Category Budget Caps**: Sets limits for specific categories with real-time aggregated spending feedback (On Track, Warning, and Exceeded statuses).
5. **Internal Account Transfers**: Supports `TRANSFER` transactions between accounts. Transfers decrease the source account, increase the destination account, keep total assets unchanged, and are excluded from dashboard income/expense totals.
6. **Autonomous Seeding**: Automatically seeds basic categories and a cash wallet upon user registration.

---

## Onboarding Guide: Getting Started

Follow these steps to spin up the local development environment. Run `cd backend` or `cd frontend` only from the project root (`Quan_ly_thu_chi_ca_nhan_2`). If your prompt already ends with `\backend>` or `\frontend>`, stay there and run the `npm.cmd` command directly.

### Prerequisites

Make sure you have **Node.js** (v18+ recommended) installed on your system.

### 1. Setup the Backend Database & Server

Open a terminal at the project root, then navigate to the `backend` folder to configure the DB and boot the API server:

```powershell
# Move to the backend folder
cd backend

# Install dependencies
npm.cmd install

# Run database migrations and generate the Prisma client
npx.cmd prisma migrate dev --name init

# Seed demo data, including July transactions and an internal transfer example
npm.cmd run prisma:seed

# Boot the API server in hot-reload development mode
npm.cmd run dev
```

* The database is initialized at `backend/prisma/dev.db`.
* The backend server runs locally on **`http://localhost:5001`**.
* Run `npm.cmd run prisma:seed` after migrations to populate the demo account and dashboard data.

### 2. Setup the Frontend Client

Open a new terminal window/tab at the project root, then navigate to the `frontend` folder to boot the client:

```powershell
# Move to the frontend folder
cd frontend

# Install dependencies
npm.cmd install

# Start the Vite development server
npm.cmd run dev
```

* The frontend client will run on **`http://localhost:5173`**.
* Open the link in your web browser to access the application.

If you are already inside `frontend`, do not run `cd frontend` again. Use:

```powershell
npm.cmd run dev
```

If you are inside `frontend` and need to start the backend in another terminal, go back to the root first:

```powershell
cd ..
cd backend
npm.cmd run dev
```

---

## Demo Credentials

The database comes pre-seeded with a default user and historical transactions:

* **Email**: `a@example.com`
* **Password**: `password123`

* Nguyen Thi Huong:
* Phone No: 0978645231
* **Password**: `password123`

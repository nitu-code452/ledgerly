# Ledgerly – Personal Finance Tracker

A full-stack MERN application for tracking **income, expenses and transactions** through a single financial dashboard, with **personalised insights** that show where your money goes.

**Tech stack:** React.js (Vite) · Node.js · Express.js · MongoDB (Mongoose) · JWT

## Features

- **Secure accounts** – register / log in with hashed passwords (bcrypt) and JWT; every query is scoped to the logged-in user.
- **Transactions** – add, filter (type, category, date range), paginate and delete income and expense entries.
- **Financial dashboard** – current balance, this month's income and spending, budget meter.
- **Spending analytics** – category breakdown for the month and a 6-month income vs. expense chart, computed with MongoDB aggregation pipelines.
- **Personalised insights** – plain-language tips generated from your data:
  - spending change vs. last month
  - biggest and fastest-growing categories
  - savings rate
  - budget usage
  - unusual transactions (more than 2× your average for that category)
- **Instant updates** – every change goes through the REST API to MongoDB and the dashboard refreshes immediately.

## Project structure

```
ledgerly/
├── server/
│   └── src/
│       ├── models/           # User, Transaction
│       ├── routes/           # auth, transactions, analytics
│       ├── middleware/auth.js
│       └── utils/insights.js # insight rules (pure functions)
└── client/
    └── src/components/       # Dashboard, TransactionForm, TransactionList, Auth
```

## API overview

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` · `/api/auth/login` | Sign up / log in |
| GET / PATCH | `/api/auth/me` | Profile, set monthly budget & currency |
| GET | `/api/transactions` | List with `type`, `category`, `from`, `to`, `page` filters |
| POST / PUT / DELETE | `/api/transactions/:id?` | Create, update, delete |
| GET | `/api/transactions/categories` | Category list |
| GET | `/api/analytics/summary` | Balance, monthly totals, category breakdown, 6-month trend |
| GET | `/api/analytics/insights` | Personalised insights |

## Running locally

Requirements: Node.js 18+, MongoDB (local or Atlas).

```bash
cd server
cp .env.example .env   # set MONGO_URI and JWT_SECRET
npm install
npm run dev            # http://localhost:5000

cd ../client
npm install
npm run dev            # http://localhost:5173
```

## Possible improvements

- Recurring transactions
- CSV import / export
- Savings goals

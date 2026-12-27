# AI Personal Finance & Market Tracker

Full-stack **MERN** personal finance tracker with AI-powered financial insights, budget planning, UPI/statement ingestion, interactive Recharts visualizations, PDF report generation, and hardened Express security.

- **Live Demo:** [https://ai-finance-market.vercel.app](https://ai-finance-market.vercel.app)

## Features

- **Authentication & Security:** Register/login with `bcrypt` password hashing, JWT session auth, `helmet` security headers, CORS protection, and `express-rate-limit`.
- **Dashboard & Analytics:** Summary cards and interactive charts built with **Recharts** and **Redux Toolkit** state management.
- **Transactions & Budgets:** Track income/expenses, categorize spending, and monitor monthly budget targets.
- **UPI / Statement Ingestion:** Dedicated ingestion service (`upiIngestionService.js`) and in-app tester for parsing transaction records with `multer` uploads.
- **AI Financial Insights:** Integrates the **OpenAI** SDK with a backend analyzer (`financeAnalyzer.js`) to generate personalized spending guidance.
- **PDF Reports:** Exportable financial summaries generated server-side with **PDFKit**.
- **Testing:** Frontend tests with **Vitest** + **React Testing Library**; backend API tests with **Jest** + **Supertest**.

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18 · Vite · Redux Toolkit · React Router · Tailwind CSS · Recharts · Axios |
| **Backend** | Node.js (ESM) · Express 4 · Mongoose / MongoDB · OpenAI API · Multer · PDFKit |
| **Security** | JWT · `bcrypt` · `helmet` · `express-rate-limit` · `dotenv` |
| **Testing & Lint** | Vitest · React Testing Library · Jest · Supertest · ESLint |
| **Deployment** | Vercel (frontend) |

## Project Structure

```text
client/
  src/
    components/      # Navbar, Sidebar, Layout, SummaryCard
    pages/           # Dashboard, Transactions, Budget, Insights, Reports, IngestionTester, Profile, Auth
    redux/           # Store + auth, budget, insight, transaction slices
    services/        # API service clients
server/
  controllers/       # Auth, transactions, budgets, dashboard, ingestion, AI, reports
  middleware/        # JWT authentication middleware
  models/            # User, Transaction, Budget schemas
  routes/            # REST API routes
  services/          # aiService, financeAnalyzer, upiIngestionService
  app.js / server.js
```

## Local Setup

```bash
git clone https://github.com/kl2300032426/ai-finance-market.git
cd ai-finance-market
```

### 1. Backend

```bash
cd server
npm install
cp .env.example .env   # Configure MongoDB URI, JWT secret, and OpenAI key
npm run dev
```

### 2. Frontend

```bash
cd ../client
npm install
npm run dev
```

## Running Tests

```bash
# Backend
cd server && npm test

# Frontend
cd client && npx vitest
```

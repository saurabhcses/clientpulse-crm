# ClientPulse CRM — Full-Stack SaaS Admin Dashboard

A production-ready B2B SaaS Client & Revenue Admin Dashboard built with **React 19, TypeScript, Tailwind CSS v4, Node.js, Express, and PostgreSQL**.

## Features
- **JWT Authentication & Role-Based Access Control (RBAC):** Admin and Viewer roles with 1-click Demo Login.
- **PostgreSQL Backend:** Parameterized SQL queries for server-side search, status filtering, sorting, and pagination.
- **KPI Overview & Revenue Chart:** Live MRR, active/onboarding client counts, and 6-month revenue growth chart.
- **Full CRUD Management:** Create, edit, and delete client accounts via validated modals (Admin-only).
- **CSV Reporting Export:** Download full client reports directly from `/api/clients/export`.
- **Interactive Demo Fallback:** Frontend automatically supports instant demo mode when previewed standalone without a backend.

## Tech Stack
- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Vite
- **Backend:** Node.js, Express 5, PostgreSQL (`pg`), JWT, bcryptjs

## Demo Credentials
- **Admin:** `demo@clientpulse.dev` / `Demo@1234`
- **Viewer:** `viewer@clientpulse.dev` / `Viewer@1234`

## Getting Started

### 1. Backend & PostgreSQL Setup
```bash
cd backend
cp .env.example .env
# Update DATABASE_URL and JWT_SECRET in .env
npm install
npm run seed
npm start
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

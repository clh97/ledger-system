# Cashflow / Personal Ledger

A personal finance and budget tracking service for managing bank accounts, transactions, point-in-time balances, recurring/future cash flow projections, project-tagged expenses, and AI-generated spending summaries. REST API in `api/` built with Node.js, Express and MongoDB, paired with a React + Vite frontend in `web/`.

## Domain

* **Accounts** — personal bank or cash accounts (checking, savings, credit, wallet), each with an opening balance and currency.
* **Transactions** — inflows and outflows tied to an account, carrying an amount, timestamp, category, optional project tag, and notes.
* **Budgets & Scheduled Items** — monthly category budgets alongside future or recurring bills and expected income used to project total balance over time.
* **Projects** — named expense buckets (e.g., *House Remodeling*, *Trip to France*) that group related transactions and track project spend against a target.
* **Insights** — on-demand LLM-generated summaries that group similar transactions and highlight top expenses.

## Auth

No authentication or authorization is required for this challenge. All API endpoints operate directly against the configured personal workspace/database.

## Running

This repository is managed as a `pnpm` workspace (`pnpm-workspace.yaml`) with `api/` and `web/` packages:

```bash
pnpm install
cp api/.env.example api/.env   # if present; configure DB connection, port, and optional LLM API key
pnpm --filter api run dev

```

## Dashboard

`web/` is the personal finance dashboard (React + Vite) that consumes the API in `api/`: it manages accounts and transactions, displays real-time and point-in-time balances, renders monthly category expense reports, shows balance projections from scheduled bills/income, tracks project spending, and triggers the AI transaction summary report. Start it with:

```bash
pnpm --filter web run dev

```

## Deployment

The API ships as a Docker image built from `api/Dockerfile` and pushed by the GitHub Actions workflow on pushes to `main`. Provisioning and deployment assets live under `api/deploy/`: Terraform infrastructure definitions in `api/deploy/terraform/` and Kubernetes manifests in `api/deploy/k8s/`. Reference documentation and project notes are kept in `_docs/`.

### Scaling to Many Users

* **Stateless API horizontal scaling:** Keep session/request state out of `api/` instances so multiple containers can sit behind a load balancer.
* **Database indexing & read scaling:** Index `(accountId, occurredAt)`, `(category, occurredAt)`, and `(projectId, occurredAt)` for fast point-in-time balance lookups, monthly aggregations, and project rollups; add read replicas or pre-aggregated monthly/balance snapshots as transaction volume grows.
* **Async LLM report generation:** Run LLM report requests asynchronously (or with short-lived caching keyed by date range/filter hash) so slow model calls do not block API workers or exhaust rate limits.
* **Caching & pagination:** Paginate transaction feeds and cache read-heavy monthly reports or projections with short TTLs.

## Routes

* `GET /health` — service and database health check
* `GET /accounts` — list all personal accounts with current balances
* `POST /accounts` — create an account
* `GET /accounts/:id` — fetch one account
* `PATCH /accounts/:id` — update account details
* `DELETE /accounts/:id` — remove an account
* `GET /accounts/:id/balance` — compute account balance at a given timestamp (`?at=ISO_DATE`) or in real time
* `GET /transactions` — list/filter transactions by account, category, project, or date range
* `POST /transactions` — record a transaction
* `PATCH /transactions/:id` — update a transaction
* `DELETE /transactions/:id` — delete a transaction
* `GET /budgets` — list monthly category budgets and scheduled future bills/income
* `POST /budgets` — create a monthly category budget or future/recurring bill or income item
* `GET /budgets/projection` — project total balance across future dates using current balances plus scheduled bills and income
* `GET /reports/monthly-categories` — expenses grouped by category per month (`?month=YYYY-MM`)
* `GET /projects` — list projects and total/category spend for each project
* `POST /projects` — create a project
* `GET /projects/:id` — fetch project details and linked transactions
* `POST /insights/report` — generate an LLM report grouping similar transactions and highlighting the most expensive ones

## Maintainability & Quality

* **Validation & error handling:** Validate request bodies, query dates, and positive/signed amounts at the boundary (e.g., Zod or class-validator) and map domain/database errors through centralized middleware in `api/src/middleware/` with consistent HTTP status codes.
* **Database design:** Store monetary values in minor units (integer cents) to avoid floating-point rounding bugs; compute historical balances deterministically from opening balance plus ordered ledger entries up to the requested timestamp; normalize or cleanly reference categories, accounts, and projects.

## Bonus: AI-Powered Insights

* Triggered from a UI button in `web/` that calls `POST /insights/report`.
* Handled by `api/src/services/` and `api/src/routes/`, sending scoped transaction data (merchant/description, amount, date, category, project) to an LLM provider (such as OpenAI or Anthropic) to group similar transactions and highlight the largest individual expenses.
* Returns a structured summary rendered cleanly in `web/` without blocking core CRUD workflows.

---

# File tree

```text
.
|-- _docs
|-- api
|   |-- deploy
|   |   |-- k8s
|   |   |   |-- configmap.yaml
|   |   |   `-- deployment.yaml
|   |   `-- terraform
|   |       |-- main.tf
|   |       `-- variables.tf
|   |-- src
|   |   |-- middleware
|   |   |   |-- errorHandler.ts
|   |   |   `-- validate.ts
|   |   |-- models
|   |   |   |-- account.ts
|   |   |   |-- budget.model.ts
|   |   |   |-- model.ts
|   |   |   |-- project.model.ts
|   |   |   |-- scheduledItem.model.ts
|   |   |   `-- transaction.model.ts
|   |   |-- routes
|   |   |   |-- accounts.ts
|   |   |   |-- budgets.ts
|   |   |   |-- insights.ts
|   |   |   |-- projects.ts
|   |   |   `-- transactions.ts
|   |   |-- services
|   |   |   |-- accountService.ts
|   |   |   |-- budgetService.ts
|   |   |   |-- insightService.ts
|   |   |   |-- projectService.ts
|   |   |   `-- transactionService.ts
|   |   |-- utils
|   |   |   |-- date.ts
|   |   |   |-- logger.ts
|   |   |   `-- money.ts
|   |   |-- db.ts
|   |   `-- index.ts
|   |-- Dockerfile
|   |-- package.json
|   |-- pnpm-lock.yaml
|   |-- pnpm-workspace.yaml
|   `-- tsconfig.json
|-- web
|   |-- public
|   |   |-- favicon.svg
|   |   `-- icons.svg
|   |-- src
|   |   |-- assets
|   |   |   |-- hero.png
|   |   |   |-- react.svg
|   |   |   `-- vite.svg
|   |   |-- pages
|   |   |   |-- Accounts.tsx
|   |   |   |-- BudgetsProjection.tsx
|   |   |   |-- InsightsReport.tsx
|   |   |   |-- MonthlyCategories.tsx
|   |   |   |-- Projects.tsx
|   |   |   `-- Transactions.tsx
|   |   |-- App.css
|   |   |-- App.tsx
|   |   |-- index.css
|   |   `-- main.tsx
|   |-- index.html
|   |-- package.json
|   |-- pnpm-lock.yaml
|   |-- tsconfig.app.json
|   |-- tsconfig.json
|   |-- tsconfig.node.json
|   `-- vite.config.ts
`-- pnpm-workspace.yaml
```
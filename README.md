# Backend Architecture

## HOW TO RUN

Create `api/.env` containing:

```ini
PORT=3000 # Mapped to 3001 on docker-compose
CORS_ORIGIN=http://localhost:5173
```

1. On your terminal, run `docker compose up --build` and wait for the three containers to spin up
2. Access front-end on [http://localhost:5173/](localhost:5173)
3. Access back-end on [http://localhost:3001/docs/](localhost:3001/docs)

## 1) System Overview

### What the system does

- Personal finance ledger API for managing accounts, transactions, budgets, scheduled cash-flow items, project-tagged spending, and monthly/project reporting.
- Exposes REST endpoints consumed by the web dashboard.

### Architecture style

- **Modular monolith** (single Express app with route/service/model modules).

### Backend components

| Component                              | Responsibility                                                      | Notes                                                      |
| -------------------------------------- | ------------------------------------------------------------------- | ---------------------------------------------------------- |
| Express API (`api/src/index.ts`)       | HTTP entrypoint, route wiring, middleware pipeline, process startup | Stateless app process                                      |
| Route modules (`api/src/routes/*`)     | Request validation and HTTP response shaping                        | Delegates domain logic to services                         |
| Service modules (`api/src/services/*`) | Business logic, aggregation, orchestration across models            | `insightService.ts` exists but report route is placeholder |
| Mongoose models (`api/src/models/*`)   | Persistence schemas, indexes, collection-level constraints          | MongoDB is source of truth                                 |
| MongoDB                                | Stores all domain entities and ledger data                          | Connected via Mongoose                                     |
| Shared middleware                      | Validation (`zod`) + centralized error mapping                      | Standard API error envelope                                |

### Module ownership (backend)

| Module       | Owns                                                                           |
| ------------ | ------------------------------------------------------------------------------ |
| Accounts     | Account CRUD, soft delete, point-in-time balance calculation                   |
| Transactions | Transaction CRUD, filters/pagination, triggers account/project metric refresh  |
| Budgets      | Monthly budget CRUD, scheduled item CRUD, projections, monthly category report |
| Projects     | Project CRUD, project spend metrics, linked transaction rollups                |
| Insights     | `POST /insights/report` endpoint currently returns a placeholder response      |

### Tech stack & deployment artifacts

- Language/runtime: TypeScript + Node.js
- Frameworks/libraries: Express 5, Mongoose, Zod
- Data store: MongoDB
- Dockerfile for API image: `api/Dockerfile.dev`

---

## 2) Core Data Flows

### Synchronous request flow (common pattern)

1. Client calls REST endpoint.
2. Route validates params/query/body via Zod middleware.
3. Route invokes service function.
4. Service reads/writes Mongoose models (MongoDB).
5. Route returns `{ data: ... }` (or report/summary payload).
6. On error, control passes to centralized error middleware for normalized error JSON.

---

## 3) Data Storage & State Management

### Persistent state (MongoDB collections)

| Collection (model) | Stored state                                                                              | Important consistency notes                                                          |
| ------------------ | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `Account`          | Name/type/currency, opening balance, cached current balance, active flag                  | `currentBalance` is cache; deterministic balance is derived from ledger transactions |
| `Transaction`      | Account-linked ledger entries (amount/type/category/date/metadata), optional project link | Primary source for historical balance and reporting                                  |
| `Budget`           | Month+category spending limits                                                            | Unique index on `(month, category)`                                                  |
| `ScheduledItem`    | Future/recurring bill/income/transfer definitions                                         | Used by projection logic                                                             |
| `Project`          | Project metadata, cached spend, cached transaction count                                  | Metrics refreshed from linked transactions                                           |

### Indexing strategy implemented

- Transactions: indexes for `(accountId, occurredAt)`, `(category, occurredAt)`, `(projectId, occurredAt)`, plus single-field filter indexes.
- Budgets: unique `(month, category)`.
- Scheduled items: account/date and active/date indexes.
- Accounts/projects: lookup/filter indexes (name/status/active/startDate).

### State and consistency model

- System of record: MongoDB
- Cache-like fields:
  - `Account.currentBalance`
  - `Project.currentSpend`
  - `Project.transactionCount`
- Recalculation strategy:
  - Derived values recomputed after transaction mutations.
  - Canonical historical queries (e.g., balance-at-time) recompute from ledger data.
- Write atomicity across documents: **[TBD / Needs Verification]** for multi-document transactional guarantees (no MongoDB transaction/session usage found in service code).

---

## 4) Cross-Cutting Concerns

### Auth & permissions

- Authentication: **not implemented**.
- Authorization/tenant isolation: **not implemented**.

### Observability

- Structured logger utility with log levels (`error`, `warn`, `info`, `debug`).
- Startup and DB lifecycle logs present.
- Health endpoint: `GET /health` returns process status/timestamp.
- Metrics/tracing/alerting integrations: **[TBD / Needs Verification]**.

### Validation & error handling

- Boundary validation via Zod middleware for body/query/params.
- Domain/service errors represented with `AppError` and mapped centrally.
- Normalized error response shape: `{ error: { code, message, timestamp, details? } }`.
- Mongoose and duplicate-key errors translated to stable API error codes/statuses.

### Security controls (currently visible)

- CORS enabled with configurable origin (`CORS_ORIGIN`, default localhost frontend).
- Config via environment variables.
- Transport security (TLS termination path): **[TBD / Needs Verification]**.
- Secret management posture: **[TBD / Needs Verification]** (K8s config includes `JWT_SECRET`, but backend auth/JWT flow is not wired in current API code).

### Reliability/retries

- DB connect includes timeout settings.
- Process exits on startup failure.
- Durable retry mechanisms (queues/jobs): **not present**.

---

## 5) Key Trade-Offs, Risks & Tech Debt

| Area                                      | Trade-off / Risk                                                   | Impact                                                                                             |
| ----------------------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| Single API service                        | Simpler development/operations vs. single runtime bottleneck       | Horizontal scaling and fault isolation are limited without additional replicas and infra hardening |
| No auth/authorization                     | Faster delivery for single-user/personal mode                      | Not safe for multi-user or internet-exposed scenarios                                              |
| Derived cache fields updated in app logic | Faster reads for current metrics                                   | Potential drift if update steps fail; no multi-document transaction boundaries                     |
| No queue/event bus                        | Lower complexity                                                   | No durable async processing, retry pipelines, or workload smoothing                                |
| Deployment artifacts mismatch             | Both K8s and Terraform paths exist; API Dockerfile missing in repo | Build/deploy reproducibility risk                                                                  |
| Potential single DB dependency            | All core data in one MongoDB backend                               | Availability/performance risk if DB is degraded                                                    |

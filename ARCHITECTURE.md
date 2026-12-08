# Backend Architecture

## 1) System Overview & Key Responsibilities

### What the system does
- Personal finance ledger API for managing accounts, transactions, budgets, scheduled cash-flow items, project-tagged spending, and monthly/project reporting.
- Exposes REST endpoints consumed by the web dashboard.

### Architecture style
- **Modular monolith** (single Express app with route/service/model modules).

### Backend components

| Component | Responsibility | Notes |
|---|---|---|
| Express API (`api/src/index.ts`) | HTTP entrypoint, route wiring, middleware pipeline, process startup | Stateless app process |
| Route modules (`api/src/routes/*`) | Request validation and HTTP response shaping | Delegates domain logic to services |
| Service modules (`api/src/services/*`) | Business logic, aggregation, orchestration across models | `insightService.ts` exists but report route is placeholder |
| Mongoose models (`api/src/models/*`) | Persistence schemas, indexes, collection-level constraints | MongoDB is source of truth |
| MongoDB | Stores all domain entities and ledger data | Connected via Mongoose |
| Shared middleware | Validation (`zod`) + centralized error mapping | Standard API error envelope |

### Module ownership (backend)

| Module | Owns |
|---|---|
| Accounts | Account CRUD, soft delete, point-in-time balance calculation |
| Transactions | Transaction CRUD, filters/pagination, triggers account/project metric refresh |
| Budgets | Monthly budget CRUD, scheduled item CRUD, projections, monthly category report |
| Projects | Project CRUD, project spend metrics, linked transaction rollups |
| Insights | `POST /insights/report` endpoint currently returns a placeholder response |

### Scale & NFRs
- Throughput target: **[TBD / Needs Verification]**
- Data volume target: **[TBD / Needs Verification]**
- Latency/availability SLO/SLA: **[TBD / Needs Verification]**
- Compliance requirements: **[TBD / Needs Verification]**

### Tech stack & deployment artifacts
- Language/runtime: TypeScript + Node.js
- Frameworks/libraries: Express 5, Mongoose, Zod
- Data store: MongoDB
- Deployment artifacts present: Kubernetes manifests (`api/deploy/k8s/`) and Terraform (`api/deploy/terraform/`)
- Dockerfile for API image: **[TBD / Needs Verification]** (repository currently lacks `api/Dockerfile`)

---

## 2) Core Data Flows

### Synchronous request flow (common pattern)
1. Client calls REST endpoint.
2. Route validates params/query/body via Zod middleware.
3. Route invokes service function.
4. Service reads/writes Mongoose models (MongoDB).
5. Route returns `{ data: ... }` (or report/summary payload).
6. On error, control passes to centralized error middleware for normalized error JSON.

### Key synchronous business flows
- **Create transaction**
  - Validate payload → confirm account (and optional project) exists → insert transaction.
  - Recompute account current balance.
  - Recompute project metrics when project is linked.
- **Get account balance at time `at`**
  - Load account opening balance.
  - Aggregate account transactions with `occurredAt <= at`.
  - Return deterministic computed balance.
- **Get budget projection**
  - Start from account `currentBalance`.
  - Evaluate active scheduled items per day up to requested horizon.
  - Return dates where net change occurs plus contributing items.

### Asynchronous/event flows
- Message queue/event bus: **none found**.
- Outbox/stream processing: **none found**.
- Current behavior labeled “secondary” in code is still in-process service work (e.g., cached metric refresh), not durable async messaging.
- Retry/backoff for background processing: **[TBD / Needs Verification]** (not implemented in current code paths).

---

## 3) Data Storage & State Management

### Persistent state (MongoDB collections)

| Collection (model) | Stored state | Important consistency notes |
|---|---|---|
| `Account` | Name/type/currency, opening balance, cached current balance, active flag | `currentBalance` is cache; deterministic balance is derived from ledger transactions |
| `Transaction` | Account-linked ledger entries (amount/type/category/date/metadata), optional project link | Primary source for historical balance and reporting |
| `Budget` | Month+category spending limits | Unique index on `(month, category)` |
| `ScheduledItem` | Future/recurring bill/income/transfer definitions | Used by projection logic |
| `Project` | Project metadata, cached spend, cached transaction count | Metrics refreshed from linked transactions |

### Indexing strategy implemented
- Transactions: indexes for `(accountId, occurredAt)`, `(category, occurredAt)`, `(projectId, occurredAt)`, plus single-field filter indexes.
- Budgets: unique `(month, category)`.
- Scheduled items: account/date and active/date indexes.
- Accounts/projects: lookup/filter indexes (name/status/active/startDate).

### State and consistency model
- System of record: MongoDB (no external cache layer found).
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

| Area | Trade-off / Risk | Impact |
|---|---|---|
| Single API service | Simpler development/operations vs. single runtime bottleneck | Horizontal scaling and fault isolation are limited without additional replicas and infra hardening |
| No auth/authorization | Faster delivery for single-user/personal mode | Not safe for multi-user or internet-exposed scenarios |
| Derived cache fields updated in app logic | Faster reads for current metrics | Potential drift if update steps fail; no multi-document transaction boundaries |
| No queue/event bus | Lower complexity | No durable async processing, retry pipelines, or workload smoothing |
| Insights endpoint placeholder | API surface exists early | Feature incomplete; external LLM path not yet active |
| Deployment artifacts mismatch | Both K8s and Terraform paths exist; API Dockerfile missing in repo | Build/deploy reproducibility risk |
| Potential single DB dependency | All core data in one MongoDB backend | Availability/performance risk if DB is degraded |

### Open questions
- Required throughput and latency targets? **[TBD / Needs Verification]**
- Expected data growth and retention policy? **[TBD / Needs Verification]**
- Production-grade auth model and secret rotation approach? **[TBD / Needs Verification]**
- Whether to introduce job queue for insights/projections/reporting workloads? **[TBD / Needs Verification]**

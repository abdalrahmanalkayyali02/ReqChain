# ReqChain

**Requirements → Plans → Delivery, with full traceability.**

Break down business requirements into linked **business** and **technical** plans, track dependencies, timelines, and progress across the full requirement lifecycle.

[![Backend](https://img.shields.io/badge/backend-.NET%20%2F%20ASP.NET%20Core-512BD4)](#tech-stack)
[![Frontend](https://img.shields.io/badge/frontend-React%20%2F%20Vite-61DAFB)](#tech-stack)
[![Status](https://img.shields.io/badge/status-early%20development-orange)](#status)
[![Dev Dashboard](https://img.shields.io/badge/dev-one--command%20startup-brightgreen)](#development-environment)

## Table of Contents

- [Overview](#overview)
- [Core Features](#core-features)
- [Tech Stack](#tech-stack)
- [Development Environment](#development-environment)
- [Data Model](#data-model-high-level)
- [Project Structure](#project-structure)
- [Roadmap](#roadmap)
- [Status](#status)

## Overview

ReqChain turns a raw business requirements document into a structured, traceable execution chain:

```
Requirement (business-level, extracted from source doc)
   └── Business Plan (acceptance criteria, scope, timeline)
          └── Technical Plan (implementation details, timeline)
```

Each node can declare **dependencies** on other nodes (requirement, business plan, or technical plan level), and the system tracks **status, progress %, start/end dates**, and rolls that data up the chain so you always know the real state of a requirement — not just its children.

Built for teams that need traceability similar to a lightweight Requirements Traceability Matrix (RTM) + WBS, without the overhead of a full enterprise PM suite.

## Core Features

- **Requirement intake** — capture business requirements with source reference (doc/section) for traceability back to the original spec.
- **Business Plan layer** — scope, acceptance criteria (Given/When/Then), owner, timeline, progress.
- **Technical Plan layer** — implementation notes, technical breakdown, timeline, progress.
- **Dependency graph** — link any node to any node (`blocks`, `requires`, `related_to`), with cycle detection to prevent invalid dependency loops.
- **Status propagation** — child status/progress changes roll up to parent (business plan → requirement), with configurable rollup rules.
- **Timeline tracking** — start/end dates and progress % at every level.
- **Dependency visualization** — graph view of blocking/blocked relationships across the requirement chain.

## Tech Stack

- **Backend:** .NET (ASP.NET Core Web API, C#)
- **Database:** MySQL (or SQL Server, if preferred with EF Core)
- **ORM:** Entity Framework Core
- **Cache/Queue:** Redis (optional — for async status propagation / notifications)
- **Frontend:** React / Next.js (admin & planning dashboard)
- **Realtime:** SignalR (optional — live progress updates)

## Development Environment

The whole stack — API, frontend, database, cache, and tooling — runs from one `docker-compose.yml` in `reqChainDev/`. A browser-based **Dev Dashboard** sits on top of it so you don't have to remember `docker compose` commands.

### Quick Start

```bash
git clone <this-repo>
cd ReqChain/reqChainDev
docker compose up -d dev-dashboard
```

Open **http://localhost:3000** → the Dev Dashboard. From there:

- **Quick Start** — one click, auto-detects whether Docker is available on your machine and launches everything the right way (Docker if present, Localhost if not).
- **All Docker / All Local / Mixed** — force every service into containers, run the app services (`backend`, `frontend`) on your host while infra (DB, Redis, etc.) stays containerized, or set the run mode per service and launch that exact combination.
- **Per-service control** — start, stop, and tail live logs for any single service, and see at a glance whether it's actually running **in Docker**, **as a local process**, or **externally** (started outside the dashboard).

No Docker installed? Skip straight to running services locally — see the **Local Mode** column below.

### Services & Ports

| Service | Purpose | URL | Docker | Local |
|---|---|---|---|---|
| **Dev Dashboard** | Control panel for this whole table | http://localhost:3000 | ✓ | `cd reqChainDev/dev-dashboard && npm install && npm run dev` |
| **Backend API** | ASP.NET Core Web API | http://localhost:5000 | ✓ | `cd backend/ReqChain.API && dotnet run --urls=http://+:5000` |
| **Frontend** | React / Vite app | http://localhost:3012 | ✓ | `cd frontend && npm install && npm run dev -- --port 3012` |
| **Nginx** | Reverse proxy / docs | http://localhost:8080/docs/ | ✓ | — (Docker only) |
| **Redis** | Cache / async messaging | `localhost:6379` | ✓ | — (Docker only) |
| **Redis Insight** | Redis GUI | http://localhost:8001 | ✓ | — (Docker only) |
| **SQL Server** | Primary database | `localhost:1433` (sa / see compose file) | ✓ | — (Docker only) |
| **CloudBeaver** | DB GUI (SQL Server) | http://localhost:8978 | ✓ | — (Docker only) |

> Infra services (Redis, SQL Server, Redis Insight, CloudBeaver, Nginx) always run in Docker — there's no meaningful "local" mode for them. Only `backend` and `frontend` support Local mode.

### Manual Docker Compose (no dashboard)

```bash
cd reqChainDev
docker compose up -d          # start everything
docker compose ps             # check status
docker compose logs -f backend
docker compose down           # stop everything
```

### Environment Notes

- The dashboard mounts the host's Docker socket (`/var/run/docker.sock`) to manage containers and reads `COMPOSE_FILE_PATH` to locate `reqChainDev/docker-compose.yml`.
- SQL Server requires `ACCEPT_EULA=Y` and a strong `SA_PASSWORD` (set in `docker-compose.yml`); `db-setup` runs `db-init.sh` once SQL Server is healthy to seed the database.
- Prefer running the dashboard itself via `docker compose up -d dev-dashboard` even in Local mode — it only needs the Docker socket to *check* status, not to run your app processes.

## Data Model (high level)

| Entity | Key Fields |
|---|---|
| `requirements` | id, title, description, source_ref, priority, phase, status |
| `business_plans` | id, requirement_id, details, acceptance_criteria, start_date, end_date, progress, status |
| `technical_plans` | id, business_plan_id, technical_details, start_date, end_date, progress, status |
| `dependencies` | id, from_id, from_type, to_id, to_type, dependency_type |

All tables follow the standard audit block convention (created_at, updated_at, created_by, updated_by, deleted_at, is_deleted, version).

## Project Structure

The project is split into two independent codebases: a **backend** (ASP.NET Core, Clean Architecture) and a **frontend** (React, feature-based, TypeScript).

### Backend — ASP.NET Core (Clean Architecture)

```
ReqChain.Backend/
├── src/
│   ├── ReqChain.Domain/
│   │   ├── Entities/
│   │   ├── Enums/
│   │   ├── ValueObjects/
│   │   ├── Common/
│   │   └── Exceptions/
│   ├── ReqChain.Application/
│   │   ├── Common/
│   │   │   ├── Interfaces/
│   │   │   ├── Behaviors/
│   │   │   ├── Mappings/
│   │   │   └── Exceptions/
│   │   ├── Requirements/
│   │   │   ├── Commands/
│   │   │   │   ├── CreateRequirement/
│   │   │   │   ├── UpdateRequirement/
│   │   │   │   └── DeleteRequirement/
│   │   │   ├── Queries/
│   │   │   │   ├── GetRequirementById/
│   │   │   │   └── GetRequirementsList/
│   │   │   └── Dtos/
│   │   ├── BusinessPlans/
│   │   │   ├── Commands/
│   │   │   ├── Queries/
│   │   │   └── Dtos/
│   │   ├── TechnicalPlans/
│   │   │   ├── Commands/
│   │   │   ├── Queries/
│   │   │   └── Dtos/
│   │   └── Dependencies/
│   │       ├── Commands/
│   │       │   ├── CreateDependency/
│   │       │   └── DeleteDependency/
│   │       ├── Queries/
│   │       └── Dtos/
│   ├── ReqChain.Infrastructure/
│   │   ├── Persistence/
│   │   │   ├── Configurations/
│   │   │   ├── Migrations/
│   │   │   └── Interceptors/
│   │   ├── Repositories/
│   │   ├── Services/
│   │   └── Identity/
│   └── ReqChain.Api/
│       ├── Controllers/
│       ├── Middlewares/
│       ├── Filters/
│       └── Extensions/
├── tests/
│   ├── ReqChain.UnitTests/
│   │   ├── Domain/
│   │   └── Application/
│   │       ├── Requirements/
│   │       ├── BusinessPlans/
│   │       ├── TechnicalPlans/
│   │       └── Dependencies/
│   ├── ReqChain.IntegrationTests/
│   │   ├── Persistence/
│   │   └── Api/
│   └── ReqChain.E2ETests/
│       └── Scenarios/
├── docs/
└── api-docs/
```

**Layer dependency rule:** `Domain` ← `Application` ← `Infrastructure` ← `Api`
(arrows point toward what depends on what; `Domain` has zero outward dependencies)

- `Domain` — no dependencies on other layers.
- `Application` — depends only on `Domain`.
- `Infrastructure` — implements `Application` interfaces (repositories, EF Core, external services).
- `Api` — composition root; wires DI, exposes controllers, depends on `Application` (and `Infrastructure` only for startup wiring).
- Commands/Queries follow CQRS-lite (each in its own folder with `Command/Query`, `Handler`, `Validator`).
- `DependencyGraphService` (cycle detection) lives in Infrastructure since it may need DB traversal.

### Frontend — React (Feature-Based, TypeScript)

```
ReqChain.Frontend/
├── src/
│   ├── app/
│   │   ├── providers/
│   │   └── store/
│   ├── features/
│   │   ├── requirements/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   ├── api/
│   │   │   ├── types/
│   │   │   ├── store/
│   │   │   ├── utils/
│   │   │   └── tests/
│   │   │       ├── unit/
│   │   │       ├── integration/
│   │   │       └── e2e/
│   │   ├── business-plans/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   ├── api/
│   │   │   ├── types/
│   │   │   └── tests/
│   │   │       ├── unit/
│   │   │       ├── integration/
│   │   │       └── e2e/
│   │   ├── technical-plans/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   ├── api/
│   │   │   ├── types/
│   │   │   └── tests/
│   │   │       ├── unit/
│   │   │       ├── integration/
│   │   │       └── e2e/
│   │   └── dependencies/
│   │       ├── components/
│   │       ├── hooks/
│   │       ├── api/
│   │       ├── types/
│   │       └── tests/
│   │           ├── unit/
│   │           ├── integration/
│   │           └── e2e/
│   ├── shared/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── lib/
│   │   ├── types/
│   │   ├── utils/
│   │   └── constants/
│   └── assets/
│       ├── icons/
│       └── styles/
├── tests/
│   ├── setup/
│   └── e2e/
│       └── scenarios/
└── public/
```

**Frontend conventions:**
- Each feature is self-contained: `components/`, `hooks/`, `api/`, `types/`, `tests/` — nothing reaches into another feature's internals directly, only via its `index.ts` public exports.
- `shared/` holds anything reused across 2+ features (design-system components, generic hooks, API client).

### Testing (backend & frontend, same convention)
- **Unit** — isolated logic (domain rules, services, components/hooks).
- **Integration** — DB/repository/API integration on backend; API + component interaction on frontend.
- **E2E / System** — full request-to-response (backend) or full user-flow (frontend) tests.

## Roadmap

- [ ] Core schema + migrations
- [ ] CRUD for Requirement / Business Plan / Technical Plan
- [ ] Dependency graph + cycle validation
- [ ] Progress rollup engine
- [ ] Dashboard UI (timeline + dependency view)
- [ ] Document intake (extract requirements from uploaded business docs)

## Status

🚧 Early development — schema and core API design in progress.

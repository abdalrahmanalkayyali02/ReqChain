# ReqChain

Break down business requirements into linked **business** and **technical** plans, track dependencies, timelines, and progress across the full requirement lifecycle.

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
│   │   │   ├── Requirement.cs
│   │   │   ├── BusinessPlan.cs
│   │   │   ├── TechnicalPlan.cs
│   │   │   └── Dependency.cs
│   │   ├── Enums/
│   │   │   ├── RequirementStatus.cs
│   │   │   ├── PlanStatus.cs
│   │   │   └── DependencyType.cs
│   │   ├── ValueObjects/
│   │   ├── Common/
│   │   │   ├── BaseEntity.cs          # Id, audit fields
│   │   │   └── AuditableEntity.cs
│   │   └── Exceptions/
│   │       └── DomainException.cs
│   │
│   ├── ReqChain.Application/
│   │   ├── Common/
│   │   │   ├── Interfaces/
│   │   │   │   ├── IApplicationDbContext.cs
│   │   │   │   ├── IRequirementRepository.cs
│   │   │   │   ├── IDependencyGraphService.cs
│   │   │   │   └── ICurrentUserService.cs
│   │   │   ├── Behaviors/                # MediatR pipeline behaviors
│   │   │   │   ├── ValidationBehavior.cs
│   │   │   │   └── LoggingBehavior.cs
│   │   │   ├── Mappings/                 # AutoMapper profiles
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
│   │   ├── Dependencies/
│   │   │   ├── Commands/
│   │   │   │   ├── CreateDependency/     # includes cycle-validation
│   │   │   │   └── DeleteDependency/
│   │   │   ├── Queries/
│   │   │   │   └── GetDependencyGraph/
│   │   │   └── Dtos/
│   │   └── DependencyInjection.cs        # AddApplication() extension
│   │
│   ├── ReqChain.Infrastructure/
│   │   ├── Persistence/
│   │   │   ├── ApplicationDbContext.cs
│   │   │   ├── Configurations/            # EF Core entity configs (Fluent API)
│   │   │   │   ├── RequirementConfiguration.cs
│   │   │   │   ├── BusinessPlanConfiguration.cs
│   │   │   │   ├── TechnicalPlanConfiguration.cs
│   │   │   │   └── DependencyConfiguration.cs
│   │   │   ├── Migrations/
│   │   │   └── Interceptors/              # audit fields auto-fill
│   │   ├── Repositories/
│   │   │   ├── RequirementRepository.cs
│   │   │   ├── BusinessPlanRepository.cs
│   │   │   ├── TechnicalPlanRepository.cs
│   │   │   └── DependencyRepository.cs
│   │   ├── Services/
│   │   │   ├── DependencyGraphService.cs  # cycle detection, traversal
│   │   │   └── ProgressRollupService.cs
│   │   ├── Identity/                      # auth, current user
│   │   └── DependencyInjection.cs         # AddInfrastructure() extension
│   │
│   └── ReqChain.Api/
│       ├── Controllers/
│       │   ├── RequirementsController.cs
│       │   ├── BusinessPlansController.cs
│       │   ├── TechnicalPlansController.cs
│       │   └── DependenciesController.cs
│       ├── Middlewares/
│       │   └── ExceptionHandlingMiddleware.cs
│       ├── Filters/
│       ├── Extensions/
│       │   └── SwaggerConfiguration.cs
│       ├── appsettings.json
│       ├── appsettings.Development.json
│       └── Program.cs                     # composition root, DI wiring
│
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
│   │   └── Api/                          # WebApplicationFactory-based
│   └── ReqChain.E2ETests/
│       └── Scenarios/
│
├── docs/
│   ├── erd.md
│   └── architecture.md
│
├── api-docs/
│   ├── openapi.json
│   └── postman-collection.json
│
├── ReqChain.sln
└── README.md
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
│   │   ├── App.tsx
│   │   ├── routes.tsx
│   │   ├── providers/               # QueryClientProvider, ThemeProvider, etc.
│   │   └── store/                   # root store setup (if using Redux/Zustand)
│   │
│   ├── features/
│   │   ├── requirements/
│   │   │   ├── components/
│   │   │   │   ├── RequirementList.tsx
│   │   │   │   ├── RequirementForm.tsx
│   │   │   │   └── RequirementCard.tsx
│   │   │   ├── hooks/
│   │   │   │   ├── useRequirements.ts
│   │   │   │   └── useRequirementForm.ts
│   │   │   ├── api/
│   │   │   │   └── requirements.api.ts
│   │   │   ├── types/
│   │   │   │   └── requirement.types.ts
│   │   │   ├── store/                # feature-local state slice, if needed
│   │   │   ├── utils/
│   │   │   ├── tests/
│   │   │   │   ├── unit/
│   │   │   │   ├── integration/
│   │   │   │   └── e2e/
│   │   │   └── index.ts              # public exports for this feature
│   │   │
│   │   ├── business-plans/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   ├── api/
│   │   │   ├── types/
│   │   │   ├── tests/
│   │   │   │   ├── unit/
│   │   │   │   ├── integration/
│   │   │   │   └── e2e/
│   │   │   └── index.ts
│   │   │
│   │   ├── technical-plans/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   ├── api/
│   │   │   ├── types/
│   │   │   ├── tests/
│   │   │   │   ├── unit/
│   │   │   │   ├── integration/
│   │   │   │   └── e2e/
│   │   │   └── index.ts
│   │   │
│   │   └── dependencies/
│   │       ├── components/
│   │       │   ├── DependencyGraph.tsx   # graph/visualization view
│   │       │   └── DependencyForm.tsx
│   │       ├── hooks/
│   │       ├── api/
│   │       ├── types/
│   │       ├── tests/
│   │       │   ├── unit/
│   │       │   ├── integration/
│   │       │   └── e2e/
│   │       └── index.ts
│   │
│   ├── shared/
│   │   ├── components/              # Button, Modal, Table, DatePicker, etc.
│   │   ├── hooks/                   # useDebounce, usePagination, etc.
│   │   ├── layouts/                 # AppLayout, AuthLayout
│   │   ├── lib/                     # axios instance, query client config
│   │   ├── types/                   # shared/global types
│   │   ├── utils/
│   │   └── constants/
│   │
│   ├── assets/
│   │   ├── icons/
│   │   └── styles/
│   │
│   └── main.tsx
│
├── tests/
│   ├── setup/                       # global test config (jest.setup.ts / vitest.setup.ts)
│   └── e2e/                         # cross-feature e2e (Playwright/Cypress)
│       └── scenarios/
│
├── public/
├── .env
├── .env.example
├── tsconfig.json
├── vite.config.ts (or next.config.js)
├── package.json
└── README.md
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

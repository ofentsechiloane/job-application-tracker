# Job Application Tracker

> A full-stack app that helps job seekers track every application, never miss a follow-up, and learn what is actually getting results.

**Live demo:** _add link_ · **Demo login:** `demo@example.com` / `demo1234` · **Demo video:** _add link_

---

## Table of Contents

- [Problem Statement](#problem-statement)
- [Why This Project Exists](#why-this-project-exists)
- [What It Does](#what-it-does)
- [The Solution](#the-solution)
- [How It Works](#how-it-works)
- [When: Timeline](#when-timeline)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Data Model](#data-model)
- [API Overview](#api-overview)
- [Getting Started](#getting-started)
- [Testing and CI](#testing-and-ci)
- [Design Decisions](#design-decisions)
- [Roadmap](#roadmap)
- [Author](#author)

---

## Problem Statement

Job seekers lose opportunities not because of a lack of skill, but because of a lack of organisation: missed follow-ups, forgotten context, and no data on what is working.

**Scenario:** Thando is applying to 40 jobs over two months.

- A recruiter calls and she cannot remember which CV version she sent or what the role involved.
- She meant to follow up on an application after a week, but nothing reminded her and the window passed.
- She gets an interview invite, but the job posting has been taken down and she has no copy of the description.
- After 30 applications and 2 interviews, she has no idea why it is not working. Is it the CV? The type of company? Too few follow-ups?

Most people manage this with a spreadsheet, scattered emails, and bookmarks. That breaks down quickly once the number of applications grows.

## Why This Project Exists

- **Real problem:** The job search is a pipeline problem, and most tools are either too heavy (full CRMs) or too light (a spreadsheet).
- **Personal use:** I built it to manage my own job search, so every feature answers a pain point I actually had.
- **Engineering showcase:** It exercises the things production backends need: authentication and roles, relational data modelling, background jobs, file storage, email delivery, analytics queries, testing, and deployment.

**Who it is for:** Active job seekers, especially graduates and career changers, who apply to many roles and need to stay organised under pressure.

## What It Does

| Pain point | Feature |
|---|---|
| "Where am I with each company?" | Kanban board with drag-and-drop status stages |
| "Which CV did I send them?" | Document upload with versioning per application |
| "I forgot to follow up" | Reminders delivered by email through a background job |
| "The job post is gone" | Saved job details, URL, salary and notes per application |
| "Who did I speak to?" | Contacts stored per application |
| "Why am I not getting interviews?" | Dashboard with response rate, funnel conversion, and time per stage |
| "Who is using the system?" | Role-based access with an admin view |

**Application stages:** `Wishlist → Applied → Phone Screen → Interview → Offer → Rejected / Withdrawn`

## The Solution

One place to manage the whole job search:

```
CAPTURE   Log each application in under 30 seconds
TRACK     Follow its progress on a kanban board; every status change is recorded
REMEMBER  Attach the exact CV, notes, and contacts to each application
FOLLOW UP Scheduled reminders and email notifications
LEARN     Stats dashboard shows what is converting and what is not
```

**Success metrics**

- Logging a new application takes under 30 seconds.
- No missed follow-ups: reminders fire on time.
- The user can see which CV version and which source gets the most responses.

## How It Works

```
User registers and logs in
  -> API issues a short-lived access token and a refresh token

User adds an application
  -> It appears in the Wishlist or Applied column

User drags a card to a new column
  -> API updates the status and writes a row to StatusHistory

User uploads a CV
  -> File goes to object storage; metadata is saved with an incremented version

User sets a reminder
  -> A delayed job is scheduled in the queue for the due date

Job runs at the due date
  -> Worker sends an email and marks the reminder as sent

User opens the dashboard
  -> Stats are computed from StatusHistory and Application data
     (response rate, funnel conversion, average time per stage)
```

## When: Timeline

Built over roughly 10 working days.

| Day | Focus |
|---|---|
| 1 | Repo setup, Docker Compose (Postgres and Redis), schema and migrations |
| 2 | Authentication: register, login, refresh tokens, role middleware |
| 3 | Applications API: CRUD, filtering, validation |
| 4 | Frontend scaffold, auth pages, API client |
| 5 | Kanban board with drag-and-drop and status history |
| 6 | Document uploads and versioning |
| 7 | Reminders, background worker, email sending |
| 8 | Stats endpoints and dashboard charts |
| 9 | Tests and CI pipeline |
| 10 | Deployment, seed data, documentation, demo video |

## Tech Stack

| Layer | Tools |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS, dnd-kit, Recharts, TanStack Query |
| Backend | Node.js, Express, TypeScript, Zod (validation) |
| Database | PostgreSQL with Prisma ORM |
| Auth | JWT (access and refresh tokens), bcrypt, role-based middleware |
| Queue and jobs | BullMQ with Redis |
| Email | Resend (or Nodemailer with SMTP) |
| File storage | S3-compatible storage (Cloudflare R2 or AWS S3); local disk in development |
| Testing | Vitest, Supertest, React Testing Library |
| DevOps | Docker, Docker Compose, GitHub Actions |
| Deployment | Vercel (frontend), Render or Railway (API, Postgres, Redis) |
| API docs | OpenAPI / Swagger |

## Architecture

```mermaid
flowchart LR
    U[User Browser] -->|HTTPS| FE[React Frontend]
    FE -->|REST + JWT| API[Express API]
    API --> DB[(PostgreSQL)]
    API -->|enqueue reminder jobs| Q[(Redis / BullMQ)]
    Q --> W[Worker Process]
    W --> DB
    W -->|send email| MAIL[Email Provider]
    API -->|signed upload / download URLs| S3[(Object Storage)]
    FE -->|direct upload via signed URL| S3
```

**Key points**

- **Stateless API:** all state lives in Postgres, Redis, and object storage, so the API can scale horizontally.
- **Separate worker:** reminders are processed by a dedicated worker, so slow email delivery never blocks API requests.
- **Signed URLs:** files are uploaded to and downloaded from storage directly, keeping large transfers off the API server.
- **Layered backend:** routes → controllers → services → data access (Prisma). Business logic lives in services, which keeps it testable.

## Project Structure

```
job-application-tracker/
├── apps/
│   ├── api/
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   ├── migrations/
│   │   │   └── seed.ts
│   │   ├── src/
│   │   │   ├── config/            # env validation, constants
│   │   │   ├── middleware/        # auth, roles, error handler, rate limit
│   │   │   ├── modules/
│   │   │   │   ├── auth/          # routes, controller, service, schemas
│   │   │   │   ├── applications/
│   │   │   │   ├── documents/
│   │   │   │   ├── reminders/
│   │   │   │   ├── contacts/
│   │   │   │   ├── stats/
│   │   │   │   └── admin/
│   │   │   ├── jobs/              # queue definitions and processors
│   │   │   ├── lib/               # prisma client, mailer, storage, logger
│   │   │   ├── app.ts
│   │   │   ├── server.ts          # HTTP entry point
│   │   │   └── worker.ts          # background worker entry point
│   │   ├── tests/
│   │   └── package.json
│   └── web/
│       ├── src/
│       │   ├── api/               # API client and query hooks
│       │   ├── components/        # board, cards, forms, charts, UI
│       │   ├── features/          # auth, applications, dashboard, documents
│       │   ├── pages/
│       │   ├── hooks/
│       │   ├── lib/
│       │   └── main.tsx
│       └── package.json
├── docs/
│   ├── architecture.png
│   └── screenshots/
├── .github/
│   └── workflows/
│       └── ci.yml
├── docker-compose.yml
├── .env.example
├── package.json                   # workspace root
├── LICENSE
└── README.md
```

## Data Model

```mermaid
erDiagram
    USER ||--o{ APPLICATION : owns
    APPLICATION ||--o{ STATUS_HISTORY : records
    APPLICATION ||--o{ REMINDER : has
    APPLICATION ||--o{ DOCUMENT : has
    APPLICATION ||--o{ CONTACT : has

    USER {
        uuid id PK
        string email
        string passwordHash
        enum role
    }
    APPLICATION {
        uuid id PK
        uuid userId FK
        string company
        string position
        enum status
        string jobUrl
        string location
        int salary
        text notes
        date appliedAt
    }
    STATUS_HISTORY {
        uuid id PK
        uuid applicationId FK
        enum fromStatus
        enum toStatus
        datetime changedAt
    }
    REMINDER {
        uuid id PK
        uuid applicationId FK
        datetime dueAt
        string message
        datetime sentAt
    }
    DOCUMENT {
        uuid id PK
        uuid applicationId FK
        string fileName
        string storageKey
        int version
        enum type
    }
    CONTACT {
        uuid id PK
        uuid applicationId FK
        string name
        string email
        string role
    }
```

## API Overview

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in, receive tokens |
| POST | `/api/auth/refresh` | Refresh the access token |
| GET | `/api/applications` | List applications (filter by status, search) |
| POST | `/api/applications` | Create an application |
| PATCH | `/api/applications/:id` | Update details or status |
| DELETE | `/api/applications/:id` | Delete an application |
| POST | `/api/applications/:id/documents` | Get a signed upload URL and register a document |
| GET | `/api/applications/:id/documents` | List document versions |
| POST | `/api/applications/:id/reminders` | Schedule a reminder |
| GET | `/api/stats/overview` | Response rate, funnel, time per stage |
| GET | `/api/admin/users` | List users (admin only) |

Full interactive docs are available at `/api/docs` when the API is running.

## Getting Started

**Prerequisites:** Node.js 20+, Docker, and npm.

```bash
# 1. Clone
git clone https://github.com/<your-username>/job-application-tracker.git
cd job-application-tracker

# 2. Configure environment
cp .env.example .env

# 3. Start Postgres and Redis
docker compose up -d

# 4. Install dependencies
npm install

# 5. Run migrations and seed demo data
npm run db:migrate
npm run db:seed

# 6. Start everything (API, worker, web)
npm run dev
```

- Web app: http://localhost:5173
- API: http://localhost:4000
- API docs: http://localhost:4000/api/docs

**Environment variables (`.env.example`)**

```
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/jobtracker
REDIS_URL=redis://localhost:6379
JWT_ACCESS_SECRET=change-me
JWT_REFRESH_SECRET=change-me-too
EMAIL_API_KEY=
EMAIL_FROM=no-reply@example.com
STORAGE_BUCKET=
STORAGE_ENDPOINT=
STORAGE_ACCESS_KEY=
STORAGE_SECRET_KEY=
CLIENT_URL=http://localhost:5173
```

## Testing and CI

```bash
npm run test          # unit and integration tests
npm run test:api      # API only
npm run lint          # ESLint and type checks
```

GitHub Actions runs linting, type checks, and tests against a Postgres service container on every push and pull request.

## Design Decisions

- **Queue instead of plain cron:** BullMQ gives retries, delayed jobs, and visibility into failures, which matter when an email must reliably go out.
- **Status history table:** storing every transition, rather than only the current status, is what makes funnel and time-per-stage analytics possible.
- **Signed URLs for files:** keeps the API light and avoids proxying large uploads.
- **Validation at the edge:** every request body is validated with Zod before it reaches business logic.
- **Monorepo:** frontend and backend live together so reviewers can see the whole system in one place.
- **Security basics:** hashed passwords, short-lived access tokens, rate limiting on auth routes, file type and size limits, and per-user data isolation on every query.

## Roadmap

- [ ] Weekly email digest ("3 follow-ups due this week")
- [ ] Import job details from a URL
- [ ] CSV export
- [ ] Interview preparation notes and checklist per application
- [ ] Dark mode
- [ ] Browser extension to save a job posting in one click

## Author

**Your Name**
[Portfolio](https://your-site.com) · [LinkedIn](https://linkedin.com/in/your-handle) · [GitHub](https://github.com/your-username)

Licensed under the MIT License.
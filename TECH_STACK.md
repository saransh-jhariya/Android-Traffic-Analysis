# Technical Architecture

## System Components

| Component | Role |
|---|---|
| Genymotion | Android emulator running target apps |
| Burp Suite Community | Proxy intercepting emulator traffic |
| Next.js Frontend | Research UI — import, analyze, report |
| FastAPI Backend | REST API, parsing, business logic |
| PostgreSQL | Persistent storage for sessions, requests, findings |
| Redis | Job queue for async parsing and report generation |
| Local filesystem | Raw import files, generated reports |

---

## Technology Stack

### Frontend
| Technology | Version | Purpose |
|---|---|---|
| Next.js | 14+ (App Router) | React framework, file-based routing |
| TypeScript | 5+ | Type safety |
| Tailwind CSS | 3+ | Utility-first styling |
| shadcn/ui | latest | Component library |
| TanStack Query | 5+ | Server state, caching |
| TanStack Table | 8+ | Virtualized request table |
| Zustand | 4+ | Client state (filters, selections) |
| React Hook Form + Zod | latest | Forms and validation |

### Backend
| Technology | Version | Purpose |
|---|---|---|
| FastAPI | 0.110+ | REST API framework |
| Python | 3.11+ | Runtime |
| SQLAlchemy | 2.0+ | ORM (async) |
| Alembic | latest | DB migrations |
| Pydantic v2 | latest | Schema validation |
| Celery | 5+ | Async task queue (parsing, reports) |
| Redis | 7+ | Celery broker + result backend |
| WeasyPrint | latest | PDF generation |
| python-multipart | latest | File upload handling |

### Database
| Technology | Purpose |
|---|---|
| PostgreSQL 16 | Primary data store |
| pgvector (optional) | Future: semantic search on request bodies |

### Dev Tools
| Tool | Purpose |
|---|---|
| Docker + Docker Compose | Local environment orchestration |
| Ruff | Python linting/formatting |
| ESLint + Prettier | JS/TS formatting |
| pytest | Backend unit + integration tests |
| Playwright | Frontend E2E tests |
| pre-commit | Git hooks |

---

## Development Stack

```
project/
├── docker-compose.yml         # postgres, redis, backend, frontend
├── .env.example
├── frontend/                  # Next.js app
└── backend/                   # FastAPI app
```

### Environment Variables
```env
# Backend
DATABASE_URL=postgresql+asyncpg://user:pass@localhost:5432/traffiq
REDIS_URL=redis://localhost:6379/0
SECRET_KEY=<random-256-bit>
JWT_ALGORITHM=HS256
JWT_EXPIRE_MINUTES=480

# Frontend
NEXT_PUBLIC_API_URL=http://localhost:8000
```

---

## Data Flow

```mermaid
flowchart TD
    A[Genymotion Emulator] -->|HTTP/HTTPS via proxy| B[Burp Suite :8080]
    B -->|Export XML| C[Researcher uploads file]
    C -->|POST /sessions/:id/import| D[FastAPI]
    D -->|Enqueue parse job| E[Redis Queue]
    E -->|Worker processes| F[BurpXMLParser]
    F -->|Bulk insert| G[(PostgreSQL)]
    G -->|Query API| H[Next.js Frontend]
    H -->|User tags/annotates| D
    D -->|Finding saved| G
    H -->|Request report| D
    D -->|Enqueue report job| E
    E -->|Generate PDF/MD/JSON| I[Local filesystem]
    I -->|Download link| H
```

---

## Folder Structure

```
backend/
├── app/
│   ├── main.py                  # FastAPI app init
│   ├── config.py                # Settings via pydantic-settings
│   ├── database.py              # Async engine, session factory
│   ├── models/                  # SQLAlchemy ORM models
│   │   ├── session.py
│   │   ├── request.py
│   │   ├── finding.py
│   │   └── user.py
│   ├── schemas/                 # Pydantic request/response schemas
│   │   ├── session.py
│   │   ├── request.py
│   │   ├── finding.py
│   │   └── auth.py
│   ├── routers/                 # Route handlers
│   │   ├── auth.py
│   │   ├── sessions.py
│   │   ├── requests.py
│   │   ├── findings.py
│   │   └── reports.py
│   ├── services/                # Business logic
│   │   ├── parser/
│   │   │   ├── burp_xml.py      # Burp XML parser
│   │   │   └── pcap.py          # PCAP parser (phase 2)
│   │   ├── detection/
│   │   │   ├── tracker.py       # Tracker domain matching
│   │   │   └── pii.py           # PII pattern detection
│   │   └── reporting/
│   │       ├── pdf.py
│   │       ├── markdown.py
│   │       └── json_export.py
│   ├── tasks/                   # Celery tasks
│   │   ├── celery_app.py
│   │   ├── parse_import.py
│   │   └── generate_report.py
│   └── utils/
│       ├── auth.py              # JWT helpers
│       └── pagination.py
├── alembic/                     # Migrations
├── tests/
├── data/
│   └── trackers/
│       └── tracker_domains.json # Bundled tracker list
└── requirements.txt

frontend/
├── src/
│   ├── app/                     # Next.js App Router
│   │   ├── (auth)/
│   │   │   └── login/page.tsx
│   │   ├── (app)/
│   │   │   ├── layout.tsx       # Authenticated shell
│   │   │   ├── dashboard/page.tsx
│   │   │   ├── sessions/[id]/
│   │   │   │   ├── page.tsx     # Analysis workspace
│   │   │   │   └── requests/[reqId]/page.tsx
│   │   │   ├── findings/page.tsx
│   │   │   ├── reports/page.tsx
│   │   │   └── settings/page.tsx
│   ├── components/
│   │   ├── ui/                  # shadcn/ui primitives
│   │   ├── requests/            # RequestTable, RequestDetail
│   │   ├── findings/            # FindingCard, FindingForm
│   │   ├── reports/             # ReportBuilder, ReportPreview
│   │   └── layout/              # Sidebar, Topbar
│   ├── lib/
│   │   ├── api/                 # Typed API client (fetch wrappers)
│   │   ├── store/               # Zustand stores
│   │   └── utils.ts
│   └── types/                   # Shared TypeScript interfaces
└── tailwind.config.ts
```

---

## Database Schema

```sql
-- Users (single local user, expandable)
CREATE TABLE users (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username    VARCHAR(64) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at  TIMESTAMPTZ DEFAULT now()
);

-- Research sessions (one per app under analysis)
CREATE TABLE sessions (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID REFERENCES users(id),
    name        VARCHAR(255) NOT NULL,
    app_name    VARCHAR(255),
    app_version VARCHAR(64),
    apk_hash    VARCHAR(128),
    android_ver VARCHAR(32),
    status      VARCHAR(32) DEFAULT 'active',  -- active | archived
    created_at  TIMESTAMPTZ DEFAULT now(),
    updated_at  TIMESTAMPTZ DEFAULT now()
);

-- HTTP requests from Burp export
CREATE TABLE requests (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id      UUID REFERENCES sessions(id) ON DELETE CASCADE,
    method          VARCHAR(16) NOT NULL,
    scheme          VARCHAR(8),
    host            VARCHAR(512),
    path            TEXT,
    query           TEXT,
    request_headers JSONB,
    request_body    TEXT,
    status_code     INTEGER,
    response_headers JSONB,
    response_body   TEXT,
    content_type    VARCHAR(128),
    is_tls          BOOLEAN DEFAULT true,
    tags            TEXT[],          -- ['PII','Tracker','Auth Token']
    notes           TEXT,
    is_tracker      BOOLEAN DEFAULT false,
    tracker_name    VARCHAR(128),
    tracker_category VARCHAR(64),
    captured_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ DEFAULT now()
);

-- Research findings
CREATE TABLE findings (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id  UUID REFERENCES sessions(id) ON DELETE CASCADE,
    title       VARCHAR(255) NOT NULL,
    severity    VARCHAR(16) NOT NULL,  -- critical|high|medium|low|info
    description TEXT,
    status      VARCHAR(32) DEFAULT 'open',  -- open|confirmed|dismissed
    created_at  TIMESTAMPTZ DEFAULT now(),
    updated_at  TIMESTAMPTZ DEFAULT now()
);

-- Finding ↔ Request (many-to-many)
CREATE TABLE finding_requests (
    finding_id  UUID REFERENCES findings(id) ON DELETE CASCADE,
    request_id  UUID REFERENCES requests(id) ON DELETE CASCADE,
    PRIMARY KEY (finding_id, request_id)
);

-- Generated reports
CREATE TABLE reports (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id  UUID REFERENCES sessions(id),
    title       VARCHAR(255),
    format      VARCHAR(16),  -- pdf|markdown|json
    file_path   TEXT,
    created_at  TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX idx_requests_session   ON requests(session_id);
CREATE INDEX idx_requests_host      ON requests(host);
CREATE INDEX idx_requests_tags      ON requests USING GIN(tags);
CREATE INDEX idx_requests_tracker   ON requests(is_tracker);
CREATE INDEX idx_findings_session   ON findings(session_id);
CREATE INDEX idx_findings_severity  ON findings(severity);
```

---

## API Design

Base URL: `http://localhost:8000/api/v1`

### Auth
```
POST   /auth/login              → { access_token, token_type }
POST   /auth/refresh
```

### Sessions
```
GET    /sessions                → paginated list
POST   /sessions                → create session
GET    /sessions/:id
PATCH  /sessions/:id
DELETE /sessions/:id
POST   /sessions/:id/import     → upload Burp XML (multipart)
GET    /sessions/:id/stats      → counts, tracker %, top hosts
```

### Requests
```
GET    /sessions/:id/requests   → paginated, filterable
                                   ?method=POST&host=&tag=PII&status=200&search=
GET    /requests/:id            → full request + response
PATCH  /requests/:id/tags       → { tags: string[] }
PATCH  /requests/:id/notes      → { notes: string }
```

### Findings
```
GET    /sessions/:id/findings
POST   /sessions/:id/findings   → { title, severity, description, request_ids[] }
GET    /findings/:id
PATCH  /findings/:id
DELETE /findings/:id
POST   /findings/:id/requests   → link request
DELETE /findings/:id/requests/:req_id
```

### Reports
```
POST   /sessions/:id/reports    → { title, format, finding_ids[], include_requests: bool }
GET    /sessions/:id/reports
GET    /reports/:id/download    → file stream
```

---

## Security Controls

- **Authentication:** JWT (HS256), stored in `httpOnly` cookie + short-lived access token.
- **Local only:** Backend binds to `127.0.0.1` by default. No public exposure.
- **File upload validation:** Accept only `.xml` and `.pcap` extensions; max 100MB; virus-safe path handling.
- **SQL injection:** Prevented by SQLAlchemy ORM parameterized queries throughout.
- **No outbound calls:** Platform never phones home. Tracker list updated manually.
- **Secret management:** All secrets in `.env`, never committed. `.env.example` provided.
- **CORS:** Restricted to `http://localhost:3000` only.

---

## Deployment Strategy

### Local Development (Docker Compose)

```yaml
# docker-compose.yml (abbreviated)
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: traffiq
      POSTGRES_USER: traffiq
      POSTGRES_PASSWORD: traffiq
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports: ["5432:5432"]

  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]

  backend:
    build: ./backend
    command: uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
    environment:
      DATABASE_URL: postgresql+asyncpg://traffiq:traffiq@postgres:5432/traffiq
      REDIS_URL: redis://redis:6379/0
    ports: ["8000:8000"]
    volumes:
      - ./backend:/app
      - ./data/reports:/app/reports

  worker:
    build: ./backend
    command: celery -A app.tasks.celery_app worker --loglevel=info
    depends_on: [redis, postgres]

  frontend:
    build: ./frontend
    command: npm run dev
    ports: ["3000:3000"]
    volumes:
      - ./frontend:/app
```

### Running locally without Docker
```bash
# Backend
cd backend && pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload &
celery -A app.tasks.celery_app worker &

# Frontend
cd frontend && npm install && npm run dev
```

### Production (self-hosted, optional)
- Run behind `nginx` on localhost with a self-signed cert.
- Use `pm2` or `systemd` to manage processes.
- Automated PostgreSQL backups via `pg_dump` cron job.

# Scrapr Project Documentation

> **AI Agent Context**: This document is the single source of truth for the Scrapr project. Read this before making any changes, adding features, or debugging issues. Both frontend (Next.js) and backend (FastAPI) are documented here.

---

## 1. Project Overview

**Scrapr** is an AI-powered universal web scraping service that allows users to extract structured data, collect assets (images, documents, videos), and generate AI summaries from any webpage.

### Core Value Proposition
- **AI-Powered Extraction**: Natural language prompts to extract data — no XPath/CSS selectors needed
- **Asset Collection**: Automatic detection and collection of images, PDFs, documents, videos
- **Async Processing**: Background job handling with real-time progress updates
- **Multi-Page Crawling**: Configurable page depth (1-5) for crawling linked pages
- **Structured Output**: Clean JSON/CSV export ready for analysis

### Production URLs
- Frontend: `https://scrape.calvinandrean.web.id`
- Backend API: `https://api.scrape.calvinandrean.web.id` (proxied via nginx)
- API Docs: `/docs` (Swagger UI)

---

## 2. Tech Stack

### Backend (Python)
| Component | Technology | Purpose |
|-----------|------------|---------|
| Framework | FastAPI 0.115 | REST API with auto-generated docs |
| Database | PostgreSQL 16+ | Job storage, user auth |
| ORM | SQLAlchemy 2.0 | Async database operations |
| Scraping | Playwright + Scrapling | Headless browser automation |
| LLM | OpenRouter (StepFun 3.5 Flash) | AI extraction and summarization |
| Auth | JWT + Refresh Tokens | Stateless authentication |
| Passwords | Passlib (PBKDF2) | Secure password hashing |

### Frontend (TypeScript/React)
| Component | Technology | Purpose |
|-----------|------------|---------|
| Framework | Next.js 14 (App Router) | React framework with SSR |
| Styling | Tailwind CSS 3.4 | Utility-first CSS |
| UI Kit | shadcn/ui components | Pre-built accessible components |
| Fonts | Syne (headings), DM Sans (body) | Typography system |
| Icons | Lucide React | Consistent icon library |
| Toast | Sonner | Notification system |
| Markdown | ReactMarkdown | Render AI summaries |
| HTTP | Axios | API communication |

---

## 3. Project Structure

```
.openclaw/workspace/projects/scrape/
├── backend/
│   ├── src/
│   │   ├── app.py              # FastAPI app, routes, background tasks
│   │   ├── auth.py             # JWT auth, Google OAuth, login/register
│   │   ├── models.py           # SQLAlchemy models (User, ScrapeJob, ScrapeAsset)
│   │   ├── database.py         # DB connection, init, session factory
│   │   └── scraper.py          # Core scraping engine (Playwright + LLM)
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx        # Landing page (marketing)
│   │   │   ├── layout.tsx      # Root layout with AuthProvider
│   │   │   ├── globals.css     # CSS variables, animations, theme
│   │   │   ├── dashboard/
│   │   │   │   └── page.tsx    # Main dashboard (authenticated)
│   │   │   ├── login/
│   │   │   │   └── page.tsx    # Login page
│   │   │   └── register/
│   │   │       └── page.tsx    # Register page
│   │   └── components/
│   │       ├── AuthContext.tsx # Auth state, login/logout, token refresh
│   │       ├── DashboardLayout.tsx # Layout wrapper with auth guard
│   │       ├── Hero.tsx        # Dashboard hero form (URL + prompt)
│   │       ├── Navbar.tsx      # Top navigation (logo, user, logout)
│   │       ├── MobileNav.tsx   # Bottom mobile navigation
│   │       ├── ResultPanel.tsx # Job result display (tabs, assets, metadata)
│   │       └── FeatureCards.tsx # Landing page feature cards
│   ├── tailwind.config.ts
│   └── Dockerfile
├── docker-compose.yml
├── .env                        # Environment variables
└── DOCUMENTATION.md            # This file
```

---

## 4. Features & User Flows

### 4.1 Authentication Flow
1. User can register with email/password or Google OAuth
2. JWT access token (short-lived, 15 min) + httpOnly refresh cookie (30 days)
3. Token auto-refresh on 401 responses
4. Protected routes redirect to `/login` if unauthenticated

**Important**: The dashboard has an auth guard that redirects unauthenticated users to login using `window.location.href` (not Next.js router) to avoid SSR issues with `useRouter`.

### 4.2 Scraping Flow
1. User enters URL and prompt (natural language)
2. Toggles asset inclusion (images, documents, videos)
3. Sets page depth (1-5)
4. Submit → Job queued → Background processing
5. Frontend polls job status every 2 seconds
6. On completion: result displayed with tabs (Overview, Raw JSON, Summary)

### 4.3 Job Status States
| Status | Color | Description |
|--------|-------|-------------|
| `queued` | Yellow (#FFFF00) | Waiting to start |
| `processing` | Yellow (#FFFF00) | Currently scraping |
| `completed` | Green (#00FF7F) | Finished successfully |
| `failed` | Red (#FF3131) | Error occurred |

### 4.4 Asset Types
- **Images**: `<img src>` tags, lazy-loaded images (scroll triggered)
- **Documents**: Links ending in `.pdf`, `.doc`, `.docx`, `.xls`, `.xlsx`, `.ppt`, `.pptx`
- **Videos**: `<video>` and `<source>` tags within video elements

---

## 5. Design System & Theme

### 5.1 Color Palette
```css
--background: #09090F       /* Deep black/blue */
--surface: #111118          /* Card backgrounds */
--surface2: #17171F         /* Secondary surfaces */
--foreground: #F0F2FF       /* Primary text */
--cyan: #00D4FF             /* Brand accent (neon cyan) */
--cyan-glow: rgba(0,212,255,0.18)
--cyan-soft: rgba(0,212,255,0.08)
--text-muted: #7B7E96       /* Secondary text */
--text-dim: #3D4060         /* Tertiary text */
--border: rgba(255,255,255,0.07) /* Subtle borders */
--destructive: #FF5C5C      /* Errors */
--success: #00E5A0          /* Success states */
--warning: #FFB547          /* Warnings */

/* Status Colors (Neon) */
--status-completed: #00FF7F /* Neon green */
--status-failed: #FF3131    /* Neon red */
--status-processing: #FFFF00 /* Neon yellow */
```

### 5.2 Typography
- **Headings**: Syne font (weights: 600, 700, 800)
- **Body**: DM Sans font (weights: 300, 400, 500, 600)
- **Large headings**: `text-5xl md:text-7xl font-extrabold`
- **Section titles**: `text-3xl sm:text-4xl font-bold`

### 5.3 Common UI Patterns

**Cards:**
```tsx
<div className="bg-surface border border-custom rounded-2xl p-6">
```

**Primary Button:**
```tsx
<button className="px-8 py-3 rounded-xl bg-cyan text-[#0A0A0F] font-bold shadow-cyan-glow hover:shadow-lg">
```

**Status Badge:**
```tsx
<span className="bg-[#00FF7F]/20 text-[#00FF7F] px-2 py-1 rounded-full text-xs">
```

**Input Fields:**
```tsx
<input className="w-full h-10 rounded-md border border-input bg-surface px-3 text-sm text-foreground focus-visible:ring-2 focus-visible:ring-cyan">
```

### 5.4 Background Effects
- Subtle grid pattern (`48px` spacing, 5% opacity)
- Radial glow orb at top-center (cyan, 12% opacity)
- All backgrounds use CSS `::before` and `::after` pseudo-elements

---

## 6. API Reference

### 6.1 Authentication Endpoints
All auth endpoints return `{ access_token, token_type: "bearer", user }`

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Email/password registration |
| POST | `/api/auth/login` | Email/password login (form data) |
| GET | `/api/auth/google` | Initiate Google OAuth flow |
| GET | `/api/auth/google/callback` | OAuth callback (redirects to frontend) |
| POST | `/api/auth/refresh` | Refresh access token (uses httpOnly cookie) |
| POST | `/api/auth/logout` | Clear refresh cookie |
| GET | `/api/auth/me` | Get current user info |

### 6.2 Scrape Endpoints (Protected)
Require `Authorization: Bearer <access_token>` header

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/scrape` | Create new scrape job (async) |
| GET | `/api/scrape/{job_id}` | Get job details + result |
| GET | `/api/jobs?limit=20&offset=0` | List user's jobs |

### 6.3 Request/Response Examples

**Create Job:**
```bash
POST /api/scrape
Content-Type: application/json
Authorization: Bearer <token>

{
  "url": "https://example.com",
  "prompt": "Extract all product names and prices",
  "include_images": true,
  "include_documents": true,
  "include_videos": false,
  "page_depth": 1
}
```

**Response:**
```json
{
  "job_id": "uuid-string",
  "status": "queued",
  "progress": 0
}
```

**Get Job Result:**
```json
{
  "job_id": "uuid-string",
  "status": "completed",
  "progress": 100,
  "result": {
    "summary": "AI-generated human-readable summary",
    "extracted_data": {
      "products": [...],
      "assets": {
        "images": ["https://..."],
        "documents": ["https://..."],
        "videos": []
      }
    },
    "metadata": {
      "title": "Page Title",
      "description": "Meta description",
      "items_found": 5,
      "response_time_ms": 1234,
      "pages_scraped": 1
    }
  }
}
```

---

## 7. Database Schema

### Users Table
```sql
id: UUID PRIMARY KEY
email: VARCHAR(255) UNIQUE
hashed_password: TEXT (nullable for OAuth)
google_id: VARCHAR(255) UNIQUE (nullable)
name: VARCHAR(255)
avatar_url: TEXT
created_at: TIMESTAMP
updated_at: TIMESTAMP
```

### ScrapeJobs Table
```sql
id: UUID PRIMARY KEY
url: TEXT NOT NULL
prompt: TEXT
status: VARCHAR(20) DEFAULT 'queued'
result: JSONB
error: TEXT
created_at: TIMESTAMP
completed_at: TIMESTAMP
user_id: UUID (foreign key)
job_metadata: JSONB
progress: INTEGER DEFAULT 0 (0-100)
page_depth: INTEGER DEFAULT 1
include_images: BOOLEAN DEFAULT true
include_documents: BOOLEAN DEFAULT true
include_videos: BOOLEAN DEFAULT false
```

### ScrapeAssets Table
```sql
id: UUID PRIMARY KEY
job_id: UUID
asset_type: VARCHAR(20) -- 'image', 'document', 'video'
url: TEXT
local_path: TEXT (for future file storage)
created_at: TIMESTAMP
```

---

## 8. Key Implementation Details

### 8.1 Scraping Engine (scraper.py)
- Uses Playwright with Chromium (headless)
- Scrolls page to trigger lazy-loaded images
- Chunks text at ~15,000 characters with 300-500 char overlap
- Calls LLM per chunk, then merges results
- Supports multi-page crawling (same domain only)
- Max 10 pages per job to prevent runaway crawling

### 8.2 LLM Integration
- Provider: OpenRouter (StepFun Step-3.5-Flash)
- Auto-detects language (English/Indonesian) from prompt
- System prompt enforces JSON-only output
- Removes markdown code fences from LLM response
- Separate call to generate human-friendly summary

### 8.3 Frontend State Management
- Auth state managed via `AuthContext` (React Context)
- Axios interceptors for automatic token refresh on 401
- Polling mechanism for job status updates
- Job list auto-refreshes every 30 seconds

### 8.4 SSR Safety
**Critical for AI Agents:** Components using `useRouter` from `next/navigation` can cause SSR errors. The project has been fixed to:
- Use `window.location.href` for programmatic redirects (in `useEffect`)
- Use Next.js `<Link>` component for navigation instead of `router.push`

---

## 9. Environment Variables

### Backend (.env)
```env
OPENROUTER_API_KEY=sk-or-v1-...
DATABASE_URL=postgresql://user:pass@host/db?schema=scrape
JWT_SECRET=your-secret-key
ACCESS_TOKEN_EXPIRE_MINUTES=15
REFRESH_TOKEN_EXPIRE_DAYS=30
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
FRONTEND_URL=https://scrape.calvinandrean.web.id
```

### Frontend (.env)
```env
NEXT_PUBLIC_API_URL=  # Empty for same-origin (proxied via nginx)
# Or set to full backend URL for local dev: http://localhost:8080
```

---

## 10. Common Tasks for AI Agents

### Adding a New Feature
1. Backend: Add model fields in `models.py`, create Alembic migration if needed
2. Backend: Update Pydantic schemas and API endpoints in `app.py`
3. Frontend: Update TypeScript interfaces to match API changes
4. Frontend: Modify components in `src/components/`
5. Test locally with `docker-compose up --build`

### Debugging
- Check backend logs: `docker logs scrape-backend`
- Check frontend logs: `docker logs scrape-frontend`
- API docs available at `/docs` when backend is running
- Database: Connect to PostgreSQL directly to inspect data

### Styling Guidelines
- Always use CSS variables from `globals.css` (e.g., `bg-surface`, `text-cyan`)
- Use `border-custom` for consistent borders
- Use `rounded-xl` or `rounded-2xl` for cards
- Status colors: green (#00FF7F), yellow (#FFFF00), red (#FF3131)
- Hover effects: `hover:border-cyan`, `hover:-translate-y-1`, `hover:shadow-lg`

### Adding New Asset Types
1. Update `extract_assets()` in `scraper.py`
2. Add checkbox in `Hero.tsx`
3. Update `ScrapeRequest` schema in `app.py`
4. Update database model `include_*` flags

---

## 11. Known Issues & Gotchas

1. **Router Hook SSR**: Never use `useRouter` from `next/navigation` in components that render during SSR. Use `<Link>` or `window.location` instead.

2. **Token Expiry**: Access tokens expire in 15 minutes. Frontend auto-refreshes, but long-running operations may need to handle 401s gracefully.

3. **Playwright Memory**: Headless browsers consume significant memory. Backend has `--disable-dev-shm-usage` flag for Docker.

4. **LLM Rate Limits**: OpenRouter free tier has rate limits. Heavy usage may require paid tier or different provider.

5. **CORS**: Frontend and backend must share the same origin in production (proxied via nginx) for cookies to work properly.

6. **Asset URLs**: Asset URLs from scraped pages may be relative. Backend converts to absolute URLs but doesn't validate accessibility.

---

## 12. Future Roadmap (Phase 2+)

- [ ] ZIP download of collected assets
- [ ] Webhook notifications for job completion
- [ ] Scheduled/recurring scrapes
- [ ] Advanced extraction templates (save & reuse prompts)
- [ ] CSV export alongside JSON
- [ ] Admin dashboard
- [ ] Team/organization support
- [ ] Proxy rotation for blocked sites

---

**Last Updated:** 2026-03-06  
**Maintainer:** Calvin Andrean

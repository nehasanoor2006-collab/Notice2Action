# NOTICE2ACTION

**Every opportunity. One clear action plan.**

Built for the **Agentware 72-Hour Hackathon — Track 2: Life Admin**.

NOTICE2ACTION is an AI-powered personal opportunity application agent that converts scholarship, internship, fellowship, and competition notices into personalized, evidence-backed application workflows:

**Notice → Structured Extraction → Eligibility Assessment → Missing Requirements → Personalized Action Plan → Application Tracker → Notice Change Detection**

---

## Quick Start — Docker (Recommended for Judges)

Evaluate the complete workflow in under 5 minutes with **zero API keys or database setup**.

### Prerequisite
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running.

### Run the App

1. Clone the repository and enter the project directory:
   ```bash
   git clone <repository-url>
   cd NOTICE2ACTION
   ```

2. Build and start the container:
   ```bash
   docker compose up --build
   ```

3. Open **`http://localhost:3000/demo`** in your browser.

> **Zero-Credential Demo Mode:** `docker-compose.yml` starts NOTICE2ACTION with empty Supabase and Gemini variables. Demo Mode runs in an isolated browser workspace (`localStorage`) without Supabase or Gemini API credentials, and uses a deterministic rule-based parser labeled **`Demo Simulation`** (never misrepresented as live Gemini AI).

### Stop the Container

Press `Ctrl+C` in the terminal running Docker Compose, or run:

```bash
docker compose down
```

---

## Run Locally Without Credentials

If you prefer running Node.js directly (Node 20+ recommended) without Docker or external credentials:

```bash
npm ci
npm run dev
```

Then open **`http://localhost:3000/demo`**.

---

## Demo Walkthrough (Under 15 Minutes)

All Demo Mode routes live under `/demo` and use the pre-loaded sample profile (**Aarav Sharma**, B.Tech CSE 2027, CGPA 8.6):

1. **Dashboard (`/demo`)**: Inspect KPI counts, deadline indicators, and the three pre-loaded sample opportunities:
   - *Apex Cloud & AI Summer Internship 2027* (`/demo/opportunities/demo-opp-1`)
   - *Horizon STEM Excellence Scholarship 2027* (`/demo/opportunities/demo-opp-2`)
   - *National Civic AI Hackathon 2026-27* (`/demo/opportunities/demo-opp-3`)
2. **Analyze a Notice (`/demo/analyze`)**: Click **Analyze Notice** in the sidebar, click **Load Sample Fellowship Notice** (or upload any text-based PDF), and click **Run Notice2Action Agent** to stream real backend SSE stages (`reading_notice` → `extracting_requirements` → `checking_profile` → `assessing_eligibility` → `creating_action_plan` → `saving_results`). You can test **Stop Agent** mid-run to abort via `AbortController`.
3. **Inspect Evidence & Eligibility**: Open any opportunity to review **Overview & Evidence** (verbatim snippets and page citations), **Eligibility Breakdown** (satisfied, unsatisfied, and missing profile/notice facts), and **Action Plan** (check off tasks or add custom tasks).
4. **Test Notice Change Detection**: Open **Apex Cloud & AI Summer Internship 2027** → **Change Detection** tab → click **Load Sample Addendum v2** → **Compare Versions** to see side-by-side diffs for deadline, CGPA threshold, required documents, and application steps.
5. **Test Safety Guardrails & Audit Log**: Change an opportunity's status to **Submitted** in **Opportunities** (`/demo/opportunities`) or the detail header to trigger the explicit human confirmation modal, then review **Agent Activity** (`/demo/activity`). Use **Reset Sample Data** in the sidebar anytime to restore defaults.

---

## Key Capabilities & Safety Guardrails

1. **PDF Text Extraction & Evidence Preservation**
   - Server-side text extraction via `unpdf` with explicit `[Page N]` markers.
   - Rejects empty or scanned image-only PDFs cleanly rather than guessing content.
   - Attaches verbatim `evidenceSnippet` quotes and `pageReference` citations; missing deadlines or URLs stay `null` and are listed under missing/uncertain info.
2. **Personalized Eligibility Engine**
   - Evaluates extracted requirements strictly against the saved applicant profile (`educationLevel`, `college`, `courseBranch`, `graduationYear`, `skills`, `cgpaOrPercentage`, `location`).
   - Assigns `eligible`, `possibly_eligible`, `not_eligible`, or `insufficient_information` with explicit matched, failed, and missing items.
3. **Personalized Action Plan & Opportunity Tracker**
   - Generates checklists across `document`, `form`, `step`, and `verification` categories with priorities and milestone dates derived only when a deadline exists.
   - Tracks lifecycle statuses: `Saved`, `Reviewing`, `Preparing`, `Ready to Apply`, `Submitted`, `Rejected`, `Accepted`.
4. **On-Demand Notice Change Detection (Manual Re-Check)**
   - Upload a revised PDF or paste addendum text to create a new version (`v2`, `v3`, ...) and inspect changes in deadlines, eligibility, documents, and instructions.
5. **Safety & Auditability**
   - **Never auto-submits** applications or sends emails/forms automatically.
   - Requires explicit confirmation modals before marking an application `Submitted` or opening an external portal URL.
   - Provides a **Stop Agent** control during live SSE runs and records timestamped events in the **Audit Log**.

---

## Tech Stack

- **Framework**: Next.js 15 (App Router) + TypeScript
- **Styling**: Tailwind CSS v4 + Lucide Icons
- **Auth & Database**: Supabase Auth + PostgreSQL with Row-Level Security (`@supabase/ssr`, `@supabase/supabase-js`)
- **AI Engine**: Google Gemini API (`@google/genai`, server-side only)
- **Validation**: Zod (`zod`)
- **PDF Extraction**: `unpdf`
- **Testing**: Vitest

---

## Architecture Overview

```text
src/
├── app/
│   ├── page.tsx                        # Landing page
│   ├── login/ & signup/                # Supabase Auth UI + password validation
│   ├── onboarding/                     # Initial applicant profile setup
│   ├── dashboard/                      # Protected workspace (Supabase + Gemini)
│   │   ├── analyze/                    # PDF/Text analyzer + Live SSE Agent Panel
│   │   ├── opportunities/              # Tracker table & 5-tab workflow detail ([id])
│   │   ├── profile/                    # Profile editor
│   │   └── activity/                   # Persistent Audit Log
│   ├── demo/                           # Isolated Demo Workspace (/demo/*)
│   └── api/
│       ├── health/                     # Capability check (no secrets exposed)
│       ├── profile/                    # GET / PUT authenticated user profile
│       ├── opportunities/              # GET / PATCH / DELETE opportunities
│       ├── tasks/                      # POST / PATCH checklist tasks
│       ├── activity/                   # GET audit logs
│       ├── notices/analyze/            # SSE streaming pipeline (PDF + Gemini + Supabase)
│       ├── notices/compare/            # SSE streaming version comparison
│       └── demo/analyze & compare/     # Isolated Demo SSE endpoints
├── lib/
│   ├── ai/gemini.ts                    # Server-only Gemini calls + Zod validation + AbortSignal
│   ├── pdf/extract.ts                  # Page-aware PDF text extractor
│   ├── schemas/notice.ts               # Zod schemas for extraction, eligibility, tasks, diffs
│   ├── supabase/                       # SSR client, browser client, middleware, DB helpers
│   └── demo/                           # Sample data + transparent Demo Simulator
└── supabase/migrations/
    └── 001_initial_schema.sql          # Tables, indexes, triggers, and RLS policies
```

---

## API Documentation

| Endpoint | Method | Auth | Description |
|---|---|---|---|
| `/api/health` | `GET` | Public | Returns non-secret flags (`supabaseConfigured`, `geminiConfigured`, `geminiModel`). |
| `/api/profile` | `GET`, `PUT` | Required | Fetches or updates the authenticated user's profile (`ProfileInputSchema`). |
| `/api/opportunities` | `GET` | Required | Lists opportunities with latest eligibility assessment and task progress. |
| `/api/opportunities/[id]` | `GET`, `PATCH`, `DELETE` | Required | Fetches full detail, updates tracker status (requires `submissionConfirmed: true` for `Submitted`), or deletes record. |
| `/api/tasks` | `POST`, `PATCH` | Required | Adds a task or toggles completion status (`pending` / `completed`). |
| `/api/activity` | `GET` | Required | Lists timestamped `agent_activity_logs` (supports `?opportunityId=`). |
| `/api/notices/analyze` | `POST` | Required | `multipart/form-data` (`file` PDF or `noticeText`). Streams SSE stages and saves records to Supabase. |
| `/api/notices/compare` | `POST` | Required | `multipart/form-data` (`opportunityId` + revised `file` or `noticeText`). Streams SSE comparison and records v(N+1) diff. |
| `/api/demo/analyze` | `POST` | None | Isolated Demo SSE analyzer (never writes to Supabase). |
| `/api/demo/compare` | `POST` | None | Isolated Demo SSE version comparison. |

---

## Tests & Verification

```bash
npm run typecheck
npm test
npm run lint
npm run build
```

---

## Optional: Enable Live AI and Authentication

> **Not required for Demo Mode.** Skip this section if you are evaluating `/demo` with Docker or `npm run dev`.

To enable persistent user accounts, PostgreSQL storage, and live Gemini API extraction under `/dashboard`:

1. **Configure Environment Variables**:
   ```bash
   cp .env.example .env.local
   ```
   Set the following values in `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL` — Your Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Your Supabase anon/public key
   - `GEMINI_API_KEY` — Your Google Gemini API key (**server-side only**, never prefixed with `NEXT_PUBLIC_`)
   - `GEMINI_MODEL` — Optional (defaults to `gemini-2.5-flash`)

2. **Run Supabase SQL Migration**:
   In the Supabase Dashboard → **SQL Editor**, execute `supabase/migrations/001_initial_schema.sql` to create `profiles`, `opportunities`, `notice_versions`, `eligibility_assessments`, `application_tasks`, and `agent_activity_logs` with Row-Level Security (`auth.uid() = user_id`).

3. **Restart & Sign Up**:
   Start the server (`npm run dev` or pass env vars to Docker) and visit `http://localhost:3000/signup`.

---

## Known Limitations

- **No OCR for Scanned PDFs**: `unpdf` extracts selectable text layers only; scanned image-only PDFs return a clear error asking the user to paste text or upload a text-based PDF.
- **No Continuous Portal Monitoring**: Notice Change Detection operates strictly as an on-demand **Manual Re-Check** when you upload a revised PDF or paste updated text; there is no background web crawler.
- **No Automated Submissions**: By design, NOTICE2ACTION never submits applications, forms, or emails automatically—final submission always remains a manual user action.

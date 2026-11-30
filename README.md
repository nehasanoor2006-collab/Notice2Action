# NOTICE2ACTION

**Every opportunity. One clear action plan.**

Built for the **Agentware 72-Hour Hackathon — Track 2: Life Admin**.

NOTICE2ACTION is an AI-powered personal opportunity application agent that converts scholarship, internship, fellowship, and competition notices into personalized, evidence-backed application workflows:

**Notice → Structured Extraction → Eligibility Assessment → Missing Requirements → Personalized Action Plan → Application Tracker → Notice Change Detection**

---

## Key Capabilities

1. **Real PDF Extraction & Evidence Preservation**
   - Server-side PDF text extraction using `unpdf` with explicit page markers (`[Page 1]`, `[Page 2]`, ...).
   - Rejects empty or scanned image-only PDFs transparently instead of hallucinating content.
   - Preserves verbatim `evidenceSnippet` quotes and `pageReference` citations for extracted criteria, documents, process steps, and conditions.
   - Never invents deadlines, official URLs, or missing eligibility rules (`null` + explicit entry in `missingOrUncertainInfo`).

2. **Personalized Eligibility Engine**
   - Compares extracted criteria strictly against the user's saved profile (`educationLevel`, `college`, `courseBranch`, `graduationYear`, `skills`, `cgpaOrPercentage`, `location`).
   - Categorizes into `eligible`, `possibly_eligible`, `not_eligible`, or `insufficient_information`.
   - Breaks down **Satisfied Requirements**, **Unsatisfied Requirements**, **Missing Information** (profile vs. notice gaps), and **Decision Reasoning**.

3. **Personalized Action Plan & Opportunity Tracker**
   - Generates categorized checklists (`document`, `form`, `step`, `verification`) with priorities and milestone dates derived only when a real deadline exists.
   - Interactive task completion persisted in PostgreSQL (`application_tasks`).
   - Tracker lifecycle statuses: `Saved`, `Reviewing`, `Preparing`, `Ready to Apply`, `Submitted`, `Rejected`, `Accepted`.

4. **Manual Notice Change Detection**
   - Upload a revised PDF or paste an addendum for any existing opportunity.
   - Stores versioned notices (`notice_versions`) and compares old vs. new across deadlines, eligibility criteria, required documents, and application instructions, explaining **why each change matters**.
   - Explicitly labeled as **Manual Re-Check** — NOTICE2ACTION never falsely claims to continuously crawl external portals.

5. **Live SSE Agent Panel & Safety Guardrails**
   - Real-time Server-Sent Events (`text/event-stream`) stream actual backend pipeline milestones (`reading_notice`, `extracting_requirements`, `checking_profile`, `assessing_eligibility`, `creating_action_plan`, `saving_results`).
   - **Stop Agent Control** uses `AbortController` to abort in-flight Gemini/workflow execution cleanly and logs the interruption.
   - **Never auto-submits** applications or sends emails. Requires explicit user confirmation modals before marking an application `Submitted` or opening external portal links.
   - Full timestamped **Audit Log** (`agent_activity_logs`).

6. **Isolated Interactive Demo Mode (`/demo`)**
   - Lets judges and reviewers test the entire workflow immediately — even without Supabase or Gemini credentials — using an isolated browser session (`localStorage`) that never touches real user database tables.
   - When `GEMINI_API_KEY` is not set, Demo Mode transparently uses a deterministic rule-based simulator labeled **`Demo Simulation`** (never misrepresented as live AI).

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

```
src/
├── app/
│   ├── page.tsx                        # Landing page
│   ├── login/ & signup/                # Supabase Auth UI + password strength rules
│   ├── onboarding/                     # Initial applicant profile setup
│   ├── dashboard/                      # Protected workspace (Supabase + Gemini)
│   │   ├── analyze/                    # PDF/Text analyzer + Live SSE Agent Panel
│   │   ├── opportunities/[id]/         # 5-tab workflow: Evidence, Eligibility, Checklist, Diffs, Audit
│   │   ├── profile/                    # Profile editor
│   │   └── activity/                   # Persistent Audit Log
│   ├── demo/                           # Completely isolated Demo Workspace (/demo/*)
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

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Fill in:
- `NEXT_PUBLIC_SUPABASE_URL` — Your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Your Supabase anon/public key
- `GEMINI_API_KEY` — Your Google Gemini API key (**server-side only**, never prefixed with `NEXT_PUBLIC_`)
- `GEMINI_MODEL` — Optional (defaults to `gemini-2.5-flash`)

### 3. Run Supabase SQL Migration

Open your Supabase Dashboard → **SQL Editor**, and run the contents of:
`supabase/migrations/001_initial_schema.sql`

This creates:
- `profiles` (with auto-creation trigger on `auth.users`)
- `opportunities`
- `notice_versions`
- `eligibility_assessments`
- `application_tasks`
- `agent_activity_logs`
- Strict Row-Level Security (RLS) policies ensuring each user can only read/write their own rows.

### 4. Start Development Server

```bash
npm run dev
```

Visit `http://localhost:3000`.

### 5. Run Tests & Typecheck

```bash
npm run typecheck
npm test
npm run build
```

---

## API Documentation

| Endpoint | Method | Auth | Description |
|---|---|---|---|
| `/api/health` | `GET` | Public | Returns non-secret configuration flags (`supabaseConfigured`, `geminiConfigured`, `geminiModel`). |
| `/api/profile` | `GET`, `PUT` | Required | Fetches or updates the authenticated user's profile (validated with `ProfileInputSchema`). |
| `/api/opportunities` | `GET` | Required | Lists opportunities with latest eligibility assessment and task progress. |
| `/api/opportunities/[id]` | `GET`, `PATCH`, `DELETE` | Required | Fetches full detail, updates tracker status (enforces `submissionConfirmed: true` when setting `Submitted`), or deletes record. |
| `/api/tasks` | `POST`, `PATCH` | Required | Adds a task or toggles completion status (`pending` / `completed`). |
| `/api/activity` | `GET` | Required | Lists timestamped `agent_activity_logs` (supports `?opportunityId=`). |
| `/api/notices/analyze` | `POST` | Required | `multipart/form-data` (`file` PDF or `noticeText`). Streams SSE stage updates and persists Opportunity, NoticeVersion, EligibilityAssessment, Tasks, and ActivityLogs. |
| `/api/notices/compare` | `POST` | Required | `multipart/form-data` (`opportunityId` + revised `file` or `noticeText`). Streams SSE comparison and records v(N+1) diff. |
| `/api/demo/analyze` | `POST` | None | Isolated Demo SSE analyzer (never writes to Supabase). |
| `/api/demo/compare` | `POST` | None | Isolated Demo SSE version comparison. |

---

## Demo Instructions (Zero-Setup Evaluation)

1. Start the app (`npm run dev`) and click **Interactive Demo** (or navigate to `/demo`).
2. Explore pre-loaded sample opportunities (*Apex Cloud & AI Summer Internship 2027*, *Horizon STEM Excellence Scholarship*, *National Civic AI Hackathon*).
3. Open **Analyze Notice** (`/demo/analyze`), click **Load Sample Fellowship Notice** (or upload any text-based PDF), and click **Run Notice2Action Agent** to watch the live SSE agent stream. Test clicking **Stop Agent** mid-run if desired.
4. Open **Apex Cloud & AI Summer Internship 2027** → **Change Detection** tab → click **Load Sample Addendum v2** → **Compare Versions** to inspect deadline, CGPA, document, and process diffs.
5. Toggle checklist items, update tracker status to **Submitted** (to trigger the safety confirmation modal), and inspect the **Agent Activity** audit log.

---

## Known Limitations

- **Scanned / Image-Only PDFs**: `unpdf` extracts selectable text layers; scanned image PDFs without embedded text return a clear error asking the user to paste text or provide a text-based PDF (OCR is not bundled).
- **On-Demand Change Detection**: Notice revisions are checked when the user manually uploads an updated PDF or text circular; there is no background web-scraping daemon.
- **No Automated Submissions**: By design (Safety & Auditability), NOTICE2ACTION prepares documents, checks eligibility, and organizes steps, leaving final portal submission strictly to the user.

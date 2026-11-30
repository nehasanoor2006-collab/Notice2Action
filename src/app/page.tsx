import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  FileSearch,
  GitCompare,
  ListChecks,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

const WORKFLOW_STAGES = [
  {
    step: "01",
    title: "Notice Upload",
    desc: "Upload official PDF circulars or paste announcement text.",
    icon: FileSearch,
  },
  {
    step: "02",
    title: "Evidence Extraction",
    desc: "Extract criteria, deadlines, documents & URLs with page citations.",
    icon: Sparkles,
  },
  {
    step: "03",
    title: "Eligibility Engine",
    desc: "Compare requirements against your profile with honest uncertainty.",
    icon: UserCheck,
  },
  {
    step: "04",
    title: "Action Plan",
    desc: "Generate a prioritized checklist of documents, forms, and steps.",
    icon: ListChecks,
  },
  {
    step: "05",
    title: "Tracker & Diffs",
    desc: "Track application status and detect changes in revised notices.",
    icon: GitCompare,
  },
];

const FEATURES = [
  {
    icon: FileSearch,
    title: "Evidence-Backed PDF Extraction",
    description:
      "Extracts real text from uploaded PDFs page-by-page, validates JSON via Zod, and attaches verbatim notice snippets so every requirement is auditable.",
  },
  {
    icon: UserCheck,
    title: "Honest Personalized Eligibility",
    description:
      "Categorizes opportunities as Eligible, Possibly Eligible, Not Eligible, or Insufficient Info — explicitly listing matched, failed, and missing facts.",
  },
  {
    icon: ListChecks,
    title: "Auto-Generated Action Checklists",
    description:
      "Turns messy circulars into prioritized tasks for documents, forms, verification gaps, and submission prep — saved directly to PostgreSQL.",
  },
  {
    icon: GitCompare,
    title: "Notice Version Change Detection",
    description:
      "Upload an addendum or revised PDF to compare v1 vs v2 across deadlines, eligibility rules, required documents, and instructions.",
  },
  {
    icon: Activity,
    title: "Live SSE Agent Transparency",
    description:
      "Watch real backend stages stream as they execute — from PDF parsing to Gemini extraction, profile checking, and database persistence.",
  },
  {
    icon: ShieldCheck,
    title: "Human-in-the-Loop Guardrails",
    description:
      "Never auto-submits forms or sends emails. Includes mid-workflow pause/stop controls, confirmation prompts, and a timestamped audit log.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-[#0B192C]">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <BrandLogo />
          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#how-it-works" className="hover:text-[#0B192C] transition-colors">
              How It Works
            </a>
            <a href="#features" className="hover:text-[#0B192C] transition-colors">
              Features
            </a>
            <a href="#safety" className="hover:text-[#0B192C] transition-colors">
              Safety & Audit
            </a>
          </nav>
          <div className="flex items-center gap-2.5">
            <Link
              href="/demo"
              className="hidden sm:inline-flex items-center rounded-lg border border-blue-200 bg-blue-50/70 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100/80 transition-colors"
            >
              Interactive Demo
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B192C] px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-[#132945] transition-colors"
            >
              Get Started
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-white via-slate-50/60 to-slate-50 pt-16 pb-20 sm:pt-24 sm:pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                Agentware 72-Hour Hackathon · Track 2: Life Admin
              </div>
              <h1 className="mt-5 font-display text-4xl font-bold tracking-tight text-[#0B192C] sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
                Every opportunity. One clear action plan.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                NOTICE2ACTION turns dense scholarship, internship, fellowship, and competition
                notices into personalized, evidence-backed application workflows — without inventing
                deadlines or taking unsafe actions.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/signup"
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-blue-600 px-6 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors"
                >
                  Get Started Free
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex h-11 items-center rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-[#0B192C] shadow-2xs hover:bg-slate-50 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  href="/demo"
                  className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/60 px-5 text-sm font-semibold text-blue-700 hover:bg-blue-100/70 transition-colors"
                >
                  Launch Live Demo
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Evidence snippets & page numbers
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Zero auto-submissions
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Version diffing for revisions
                </span>
              </div>
            </div>

            {/* Workflow Preview Card */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_12px_36px_-12px_rgba(11,25,44,0.12)] sm:p-6">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                      Live Agent Workflow Preview
                    </p>
                    <p className="mt-0.5 font-display text-sm font-semibold text-[#0B192C]">
                      Meridian Future Leaders Fellowship 2027
                    </p>
                  </div>
                  <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                    Eligible · 4/4 Matched
                  </span>
                </div>

                <div className="mt-4 space-y-2.5">
                  {[
                    {
                      stage: "1. PDF Extraction",
                      detail: "Parsed 2 pages · Found deadline Dec 22, 2026 & portal URL",
                      done: true,
                    },
                    {
                      stage: "2. Eligibility Reasoning",
                      detail: "B.Tech CS (2027) & 8.6 CGPA satisfy >= 8.0 threshold [Page 1]",
                      done: true,
                    },
                    {
                      stage: "3. Missing Info Check",
                      detail: "1 faculty recommendation letter required before submission [Page 2]",
                      done: true,
                    },
                    {
                      stage: "4. Action Plan Generated",
                      detail: "5 prioritized tasks created · Manual final submission confirmed",
                      done: true,
                    },
                  ].map((row) => (
                    <div
                      key={row.stage}
                      className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                      <div>
                        <p className="text-xs font-semibold text-[#0B192C]">{row.stage}</p>
                        <p className="text-xs text-slate-600">{row.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-200 bg-[#0B192C] px-4 py-3 text-white">
                  <div className="flex items-center gap-2 text-xs">
                    <ShieldCheck className="h-4 w-4 text-blue-400" />
                    <span>Human approval required for external actions</span>
                  </div>
                  <Link
                    href="/demo"
                    className="text-xs font-semibold text-blue-300 hover:text-white transition-colors"
                  >
                    Try in Demo →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              End-to-End Pipeline
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B192C]">
              Not just a PDF summarizer — a complete life-admin workflow
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Every stage produces structured, validated records persisted to your personal
              workspace.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {WORKFLOW_STAGES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs transition-shadow hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-blue-600">
                      {item.step}
                    </span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-[#0B192C]">
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <h3 className="mt-4 font-display text-sm font-semibold text-[#0B192C]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-y border-slate-200/80 bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              Built for Reliability
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B192C]">
              Designed for grounded reasoning and controlled autonomy
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-xl border border-slate-200/90 bg-slate-50/50 p-6 transition-colors hover:bg-white hover:border-slate-300"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B192C] text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-base font-semibold text-[#0B192C]">
                    {feat.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{feat.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Safety Section */}
      <section id="safety" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-slate-200 bg-[#0B192C] p-8 text-white sm:p-12">
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-blue-200">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Safety, Auditability & Honest AI
                </div>
                <h2 className="mt-4 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                  You remain in full control of every external action
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
                  NOTICE2ACTION never fabricates missing deadlines or profile grades, never
                  auto-submits forms, and logs every extraction, assessment, and user confirmation
                  with timestamps. You can pause or stop ongoing analysis workflows at any moment.
                </p>
              </div>
              <div className="flex flex-col gap-3 lg:col-span-4 lg:items-end">
                <Link
                  href="/signup"
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 text-sm font-semibold text-white hover:bg-blue-500 transition-colors lg:w-auto"
                >
                  Create Your Workspace
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/demo"
                  className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-white/20 bg-white/5 px-6 text-sm font-semibold text-white hover:bg-white/10 transition-colors lg:w-auto"
                >
                  Try Interactive Demo
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <BrandLogo size="sm" />
          <p>
            NOTICE2ACTION · Built for Agentware 72-Hour Hackathon (Track 2 – Life Admin). Manual
            verification always recommended before official submission.
          </p>
        </div>
      </footer>
    </div>
  );
}

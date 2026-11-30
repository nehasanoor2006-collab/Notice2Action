"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileText,
  FileUp,
  Sparkles,
  Upload,
} from "lucide-react";
import { ANALYSIS_STAGES, LiveAgentPanel } from "@/components/LiveAgentPanel";
import { EligibilityBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { SAMPLE_NOTICE_TEXT_FOR_UPLOAD } from "@/lib/demo/sample-data";
import type { LiveAgentEvent, OpportunityRecord, UserProfile } from "@/types/notice2action";

interface NoticeAnalyzerViewProps {
  mode: "real" | "demo";
  profile?: UserProfile;
  onOpportunityCreated?: (opportunity: OpportunityRecord) => void;
}

export function NoticeAnalyzerView({
  mode,
  profile,
  onOpportunityCreated,
}: NoticeAnalyzerViewProps) {
  const [inputTab, setInputTab] = useState<"pdf" | "text">("pdf");
  const [file, setFile] = useState<File | null>(null);
  const [noticeText, setNoticeText] = useState("");
  const [running, setRunning] = useState(false);
  const [events, setEvents] = useState<LiveAgentEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [createdOpportunity, setCreatedOpportunity] = useState<OpportunityRecord | null>(null);
  const [providerLabel, setProviderLabel] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  function handleStopWorkflow() {
    if (abortRef.current) {
      abortRef.current.abort();
    }
  }

  function loadSampleNotice() {
    setInputTab("text");
    setFile(null);
    setNoticeText(SAMPLE_NOTICE_TEXT_FOR_UPLOAD);
    setError(null);
  }

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCreatedOpportunity(null);
    setProviderLabel(null);
    setEvents([]);

    if (inputTab === "pdf" && !file) {
      setError("Please select a PDF notice file to upload, or switch to Paste Notice Text.");
      return;
    }
    if (inputTab === "text" && noticeText.trim().length < 30) {
      setError("Please paste at least 30 characters of official notice text.");
      return;
    }

    const formData = new FormData();
    if (inputTab === "pdf" && file) {
      formData.append("file", file);
    } else {
      formData.append("noticeText", noticeText.trim());
    }

    if (mode === "demo" && profile) {
      formData.append("profileJson", JSON.stringify(profile));
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setRunning(true);

    const endpoint = mode === "demo" ? "/api/demo/analyze" : "/api/notices/analyze";

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        body: formData,
        signal: controller.signal,
      });

      if (!response.ok) {
        const errPayload = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(errPayload?.error || `Server error (${response.status})`);
      }

      if (!response.body) {
        throw new Error("Streaming response body was unavailable.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split("\n\n");
        buffer = frames.pop() ?? "";

        for (const frame of frames) {
          const line = frame
            .split("\n")
            .find((l) => l.startsWith("data: "));
          if (!line) continue;
          const jsonStr = line.slice(6).trim();
          if (!jsonStr) continue;

          const parsed = JSON.parse(jsonStr) as LiveAgentEvent;
          setEvents((prev) => [...prev, parsed]);

          if (parsed.type === "error") {
            setError(parsed.message);
          } else if (parsed.type === "complete" && parsed.data) {
            const payload = parsed.data as {
              opportunity: OpportunityRecord;
              analysisProvider?: string;
            };
            setCreatedOpportunity(payload.opportunity);
            setProviderLabel(payload.analysisProvider ?? "gemini");
            if (onOpportunityCreated) {
              onOpportunityCreated(payload.opportunity);
            }
          }
        }
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        setEvents((prev) => [
          ...prev,
          {
            type: "aborted",
            message: "Workflow stopped by user.",
            timestamp: new Date().toISOString(),
          },
        ]);
      } else {
        setError(err instanceof Error ? err.message : "Analysis failed.");
      }
    } finally {
      setRunning(false);
      abortRef.current = null;
    }
  }

  const detailHref = createdOpportunity
    ? mode === "demo"
      ? `/demo/opportunities/${createdOpportunity.id}`
      : `/dashboard/opportunities/${createdOpportunity.id}`
    : "#";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0B192C]">
            Analyze Opportunity Notice
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Upload a PDF circular or paste notice text to extract requirements, assess eligibility,
            and build an action plan.
          </p>
        </div>

        <Button type="button" variant="secondary" size="sm" onClick={loadSampleNotice}>
          <Sparkles className="h-3.5 w-3.5 text-blue-600" />
          Load Sample Fellowship Notice
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Upload / Paste Form */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Notice Input</CardTitle>
            <CardDescription>
              Text is extracted server-side with page references preserved for evidence citations.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-4 inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setInputTab("pdf")}
                className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  inputTab === "pdf"
                    ? "bg-white text-[#0B192C] shadow-2xs"
                    : "text-slate-600 hover:text-[#0B192C]"
                }`}
              >
                <FileUp className="h-3.5 w-3.5" />
                Upload PDF
              </button>
              <button
                type="button"
                onClick={() => setInputTab("text")}
                className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  inputTab === "text"
                    ? "bg-white text-[#0B192C] shadow-2xs"
                    : "text-slate-600 hover:text-[#0B192C]"
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                Paste Notice Text
              </button>
            </div>

            {error && (
              <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleAnalyze} className="space-y-4">
              {inputTab === "pdf" ? (
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-6 py-10 text-center transition-colors hover:border-blue-400 hover:bg-blue-50/30">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-blue-600 shadow-xs ring-1 ring-slate-200">
                    <Upload className="h-5 w-5" />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-[#0B192C]">
                    {file ? file.name : "Click to select an official notice PDF"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {file
                      ? `${(file.size / 1024).toFixed(1)} KB · Ready for text extraction`
                      : "Text-based PDFs up to 10 MB supported"}
                  </p>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    className="hidden"
                    onChange={(e) => {
                      const picked = e.target.files?.[0] ?? null;
                      setFile(picked);
                      setError(null);
                    }}
                  />
                </label>
              ) : (
                <div>
                  <textarea
                    rows={11}
                    value={noticeText}
                    onChange={(e) => setNoticeText(e.target.value)}
                    placeholder="Paste the full scholarship, internship, fellowship, or competition circular here..."
                    className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-xs leading-relaxed text-[#0B192C] placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                  />
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                    <span>{noticeText.length.toLocaleString()} characters</span>
                    <span>Include deadlines, eligibility, and URLs if available</span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-slate-500">
                  {mode === "demo"
                    ? "Runs in isolated demo session (never writes to Supabase)"
                    : "Results saved securely to your workspace"}
                </span>
                <Button type="submit" variant="navy" size="lg" loading={running}>
                  Run Notice2Action Agent
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </form>

            {createdOpportunity && (
              <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                    <div>
                      <p className="text-sm font-semibold text-[#0B192C]">
                        {createdOpportunity.title}
                      </p>
                      <p className="text-xs text-slate-600">
                        {createdOpportunity.organization} ·{" "}
                        {createdOpportunity.tasks?.length ?? 0} action plan tasks generated
                      </p>
                      {providerLabel === "demo_simulation" && (
                        <p className="mt-1 text-[11px] font-medium text-amber-800">
                          Demo Mode · Simulated Rule-Based Extraction (No GEMINI_API_KEY configured)
                        </p>
                      )}
                    </div>
                  </div>
                  <EligibilityBadge status={createdOpportunity.latestEligibility?.status} />
                </div>

                <div className="mt-4 flex justify-end">
                  <Link
                    href={detailHref}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B192C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132945] transition-colors"
                  >
                    Open Full Opportunity Workflow
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Live Agent Activity Panel */}
        <div className="lg:col-span-5">
          <LiveAgentPanel
            stages={ANALYSIS_STAGES}
            events={events}
            running={running}
            onStop={handleStopWorkflow}
          />
        </div>
      </div>
    </div>
  );
}

import { cn } from "@/lib/utils";
import type { EligibilityStatus, OpportunityType, TrackerStatus } from "@/types/notice2action";

export function Badge({
  children,
  className,
  variant = "neutral",
}: {
  children: React.ReactNode;
  className?: string;
  variant?: "neutral" | "blue" | "emerald" | "amber" | "rose" | "navy";
}) {
  const styles: Record<string, string> = {
    neutral: "bg-slate-100 text-slate-700 border-slate-200",
    blue: "bg-blue-50 text-blue-700 border-blue-200",
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
    amber: "bg-amber-50 text-amber-800 border-amber-200",
    rose: "bg-rose-50 text-rose-700 border-rose-200",
    navy: "bg-[#0B192C] text-white border-[#0B192C]",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function EligibilityBadge({ status }: { status?: EligibilityStatus | null }) {
  if (!status) {
    return <Badge variant="neutral">Pending Assessment</Badge>;
  }
  const map: Record<
    EligibilityStatus,
    { label: string; variant: "emerald" | "amber" | "rose" | "neutral" }
  > = {
    eligible: { label: "Eligible", variant: "emerald" },
    possibly_eligible: { label: "Possibly Eligible", variant: "amber" },
    not_eligible: { label: "Not Eligible", variant: "rose" },
    insufficient_information: { label: "Insufficient Info", variant: "neutral" },
  };
  const cfg = map[status];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function TrackerStatusBadge({ status }: { status: TrackerStatus }) {
  const map: Record<TrackerStatus, "neutral" | "blue" | "amber" | "emerald" | "rose" | "navy"> = {
    Saved: "neutral",
    Reviewing: "blue",
    Preparing: "amber",
    "Ready to Apply": "navy",
    Submitted: "blue",
    Rejected: "rose",
    Accepted: "emerald",
  };
  return <Badge variant={map[status] || "neutral"}>{status}</Badge>;
}

export function OpportunityTypeBadge({ type }: { type: OpportunityType }) {
  const label = type.charAt(0).toUpperCase() + type.slice(1);
  return (
    <Badge variant="blue" className="bg-slate-50 text-slate-700 border-slate-200">
      {label}
    </Badge>
  );
}

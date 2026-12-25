import Link from "next/link";
import type { TraceCost, TraceSpanType, TraceStatus, TraceTokens } from "@/types/api";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<TraceStatus, string> = {
  COMPLETED: "bg-success/15 text-success",
  RUNNING: "bg-sky-500/15 text-sky-700",
  PENDING: "bg-muted text-muted-foreground",
  PARTIAL: "bg-warning/15 text-warning",
  RETRIED: "bg-amber-500/15 text-amber-700",
  FAILED: "bg-destructive/15 text-destructive",
  TIMEOUT: "bg-destructive/15 text-destructive",
  CANCELLED: "bg-zinc-500/15 text-zinc-600",
};

export function StatusBadge({ status, className }: { status: TraceStatus; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold tracking-wide",
        STATUS_STYLES[status] ?? STATUS_STYLES.PENDING,
        className,
      )}
    >
      {status}
    </span>
  );
}

export const SPAN_TYPE_LABELS: Record<TraceSpanType, string> = {
  AI_INFERENCE: "AI inference",
  DETERMINISTIC_CALCULATION: "Calculation",
  EXTERNAL_API: "External API",
  DATABASE_OPERATION: "Database",
  VALIDATION: "Validation",
  FILE_PROCESSING: "File processing",
  OTHER: "Stage",
};

export const SPAN_TYPE_COLORS: Record<TraceSpanType, string> = {
  AI_INFERENCE: "#7c3aed",
  DETERMINISTIC_CALCULATION: "#0d9488",
  EXTERNAL_API: "#2563eb",
  DATABASE_OPERATION: "#a16207",
  VALIDATION: "#0891b2",
  FILE_PROCESSING: "#db2777",
  OTHER: "#71717a",
};

export const OPERATION_LABELS: Record<string, string> = {
  FOOD_SCAN: "Food scan",
  FOOD_PHOTO_SCAN: "Food photo scan",
  PRODUCT_SCAN: "Product scan",
  TEXT_FOOD_ANALYSIS: "Text food analysis",
  VOICE_FOOD_LOGGING: "Voice food logging",
  DAY_LOG_EXTRACT: "Day log extract",
  DAY_LOG_ANALYZE: "Day log analyze",
  ESTIMATE_REFINEMENT: "Estimate refinement",
  BARCODE_LOOKUP: "Barcode lookup",
  NUTRITION_RECALCULATION: "Nutrition recalculation",
  COACH_CHAT: "Coach chat",
  DAILY_SUMMARY: "Daily summary",
  PROGRESS_PHOTO_NOTE: "Progress photo note",
  PROGRESS_PHOTO_GAP: "Progress photo gap",
  TARGET_SUGGESTION: "Target suggestion",
  PARSE_LOG: "Parse log",
  MEAL_SUGGESTIONS: "Meal suggestions",
};

export function operationLabel(operation: string) {
  return OPERATION_LABELS[operation] ?? operation;
}

export function formatDuration(ms: number | null | undefined) {
  if (ms === null || ms === undefined) return "—";
  if (ms < 1000) return `${Math.round(ms)} ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(ms < 10_000 ? 2 : 1)} s`;
  return `${Math.floor(ms / 60_000)}m ${Math.round((ms % 60_000) / 1000)}s`;
}

export function formatUsd(value: number | null | undefined) {
  if (value === null || value === undefined) return "—";
  if (value === 0) return "$0";
  if (value < 0.01) return `$${value.toFixed(5)}`;
  return `$${value.toFixed(2)}`;
}

/** Costs are list-price estimates, never billed amounts; unknown stays explicit. */
export function CostLabel({ cost }: { cost: TraceCost }) {
  if (cost.status === "not_applicable") return <span className="text-muted-foreground">n/a</span>;
  if (cost.status === "unknown" || cost.amountUsd === null) {
    return <span className="text-muted-foreground">unknown</span>;
  }
  return (
    <span title="Estimated from list prices — not a billed amount">
      ~{formatUsd(cost.amountUsd)}
      {cost.incomplete ? <span className="ml-1 text-[10px] text-warning">partial</span> : null}
    </span>
  );
}

export function TokensLabel({ tokens }: { tokens: TraceTokens }) {
  if (tokens.kind === "none" || tokens.total === 0) return <span className="text-muted-foreground">—</span>;
  return (
    <span title={tokens.kind === "estimated" ? "Estimated token count" : "Provider-reported token usage"}>
      {tokens.total.toLocaleString()}
      {tokens.kind === "estimated" ? <span className="ml-1 text-[10px] text-warning">est.</span> : null}
    </span>
  );
}

export function formatTimestamp(iso: string | null | undefined) {
  if (!iso) return "—";
  const date = new Date(iso);
  return `${date.toLocaleDateString("en-US", { month: "short", day: "numeric" })} ${date.toLocaleTimeString(
    "en-US",
    { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" },
  )}.${String(date.getMilliseconds()).padStart(3, "0")}`;
}

const TABS = [
  { href: "/observability", label: "Overview" },
  { href: "/observability/executions", label: "Executions" },
  { href: "/observability/failures", label: "Failures" },
];

export function ObservabilityTabs({
  active,
  aggregateOnly = false,
}: {
  active: "overview" | "executions" | "failures";
  aggregateOnly?: boolean;
}) {
  const tabs = aggregateOnly ? TABS.filter((tab) => tab.href !== "/observability/executions") : TABS;
  const activeHref = tabs.find((tab) => tab.label.toLowerCase() === active)?.href;
  return (
    <div className="flex gap-1 border-b border-border px-6">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          className={cn(
            "-mb-px border-b-2 px-3 py-2 text-sm transition-colors",
            tab.href === activeHref
              ? "border-success font-medium text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}

export const RANGE_PRESETS = [
  { key: "24h", label: "24 hours", ms: 86_400_000 },
  { key: "7d", label: "7 days", ms: 7 * 86_400_000 },
  { key: "30d", label: "30 days", ms: 30 * 86_400_000 },
] as const;

export function rangeFromPreset(preset?: string) {
  const match = RANGE_PRESETS.find((p) => p.key === preset) ?? RANGE_PRESETS[1];
  const to = new Date();
  return { key: match.key, from: new Date(to.getTime() - match.ms).toISOString(), to: to.toISOString() };
}

export function RangePicker({ basePath, active }: { basePath: string; active: string }) {
  return (
    <div className="inline-flex rounded-md border border-border p-0.5">
      {RANGE_PRESETS.map((preset) => (
        <Link
          key={preset.key}
          href={`${basePath}?range=${preset.key}`}
          className={cn(
            "rounded px-2.5 py-1 text-xs",
            preset.key === active ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {preset.label}
        </Link>
      ))}
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight, Lock } from "lucide-react";
import { toast } from "sonner";
import type { TraceExecutionDetail, TracePayload, TraceSpan } from "@/types/api";
import { apiClient } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CopyButton, JsonInspector } from "./json-inspector";
import {
  CostLabel,
  SPAN_TYPE_COLORS,
  SPAN_TYPE_LABELS,
  StatusBadge,
  TokensLabel,
  formatDuration,
  formatTimestamp,
  operationLabel,
} from "./shared";

type TreeNode = { span: TraceSpan; children: TreeNode[]; depth: number };

function buildTree(spans: TraceSpan[]): TreeNode[] {
  const ids = new Set(spans.map((span) => span.spanId));
  const byParent = new Map<string | null, TraceSpan[]>();
  for (const span of spans) {
    const parent = span.parentSpanId && ids.has(span.parentSpanId) ? span.parentSpanId : null;
    const list = byParent.get(parent) ?? [];
    list.push(span);
    byParent.set(parent, list);
  }
  const order = (a: TraceSpan, b: TraceSpan) =>
    new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime() || a.sequence - b.sequence;
  const build = (parent: string | null, depth: number): TreeNode[] =>
    (byParent.get(parent) ?? [])
      .sort(order)
      .map((span) => ({ span, depth, children: build(span.spanId, depth + 1) }));
  return build(null, 0);
}

function flatten(nodes: TreeNode[], collapsed: Set<string>, out: TreeNode[] = []) {
  for (const node of nodes) {
    out.push(node);
    if (!collapsed.has(node.span.spanId)) flatten(node.children, collapsed, out);
  }
  return out;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-0.5 truncate text-sm">{children}</div>
    </div>
  );
}

function PayloadPanel({
  load,
  canView,
  label,
}: {
  load: () => Promise<TracePayload>;
  canView: boolean;
  label: string;
}) {
  const [payload, setPayload] = useState<TracePayload | null>(null);
  const [loading, setLoading] = useState(false);

  if (!canView) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-dashed border-border px-3 py-3 text-xs text-muted-foreground">
        <Lock className="h-3.5 w-3.5" />
        Viewing inputs and outputs requires the “AI payload access” permission. Ask an owner to grant it on the
        Admins page.
      </div>
    );
  }
  if (!payload) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-md border border-dashed border-border px-3 py-3">
        <span className="text-xs text-muted-foreground">
          Payloads are encrypted at rest. Opening them is recorded in the audit log.
        </span>
        <Button
          size="sm"
          variant="outline"
          disabled={loading}
          onClick={async () => {
            setLoading(true);
            try {
              setPayload(await load());
            } catch (err) {
              toast.error(err instanceof Error ? err.message : "Could not load payload");
            } finally {
              setLoading(false);
            }
          }}
        >
          {loading ? "Decrypting…" : label}
        </Button>
      </div>
    );
  }
  if (!payload.available) {
    return <p className="text-xs text-muted-foreground">No payload stored (expired after retention or not captured).</p>;
  }
  return (
    <div className="space-y-4">
      <JsonInspector title="Input" value={payload.input} images={payload.images} />
      <JsonInspector title="Raw output" value={payload.rawOutput} images={payload.images} />
      <JsonInspector title="Parsed output" value={payload.parsedOutput} images={payload.images} />
    </div>
  );
}

function SpanPanel({
  span,
  spans,
  accessToken,
  canViewPayloads,
  onSelect,
}: {
  span: TraceSpan;
  spans: TraceSpan[];
  accessToken: string;
  canViewPayloads: boolean;
  onSelect: (id: string) => void;
}) {
  const [stackOpen, setStackOpen] = useState(false);
  const linkFor = (id: string | null, label: string) => {
    if (!id) return null;
    const target = spans.find((s) => s.spanId === id);
    return (
      <button type="button" className="text-success hover:underline" onClick={() => onSelect(id)}>
        {label} {target ? target.name : id}
      </button>
    );
  };
  const fallbacks = spans.filter((s) => s.fallbackOf === span.spanId);
  const retries = spans.filter((s) => s.retryOf === span.spanId);

  return (
    <Card>
      <CardHeader className="space-y-2">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <CardTitle className="break-all font-mono text-sm">{span.name}</CardTitle>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <StatusBadge status={span.status} />
              <span style={{ color: SPAN_TYPE_COLORS[span.type] }}>{SPAN_TYPE_LABELS[span.type]}</span>
              <span>· {span.origin}</span>
              {span.attempt > 1 ? <span>· attempt {span.attempt}</span> : null}
            </div>
          </div>
          <CopyButton text={span.spanId} label="Span ID" />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Field label="Started">{formatTimestamp(span.startedAt)}</Field>
          <Field label="Duration">{formatDuration(span.durationMs)}</Field>
          <Field label="Provider">{span.provider ?? "—"}</Field>
          <Field label="Model">
            <span className="font-mono text-xs">{span.model ?? "—"}</span>
          </Field>
          <Field label="Tokens in / out">
            {span.tokens.kind === "none" ? "—" : `${span.tokens.input.toLocaleString()} / ${span.tokens.output.toLocaleString()}`}
            {span.tokens.kind === "estimated" ? <span className="ml-1 text-[10px] text-warning">est.</span> : null}
          </Field>
          <Field label="Est. cost">
            <CostLabel cost={span.cost} />
          </Field>
          <Field label="Prompt">
            <span title={span.promptHash ?? undefined}>
              {span.promptName ?? (span.promptHash ? `sha256 ${span.promptHash.slice(0, 12)}…` : "—")}
            </span>
          </Field>
          <Field label="Span ID">
            <span className="font-mono text-xs">{span.spanId}</span>
          </Field>
        </div>

        {span.retryOf || span.fallbackOf || fallbacks.length || retries.length ? (
          <div className="space-y-1 rounded-md bg-muted/40 px-3 py-2 text-xs">
            {span.retryOf ? <div>{linkFor(span.retryOf, "Retry of")}</div> : null}
            {span.fallbackOf ? (
              <div>
                {linkFor(span.fallbackOf, "Fallback for")}
                {typeof span.metadata.fallbackReason === "string" ? (
                  <span className="text-muted-foreground"> — {span.metadata.fallbackReason}</span>
                ) : null}
              </div>
            ) : null}
            {retries.map((s) => (
              <div key={s.spanId}>{linkFor(s.spanId, "Retried as")}</div>
            ))}
            {fallbacks.map((s) => (
              <div key={s.spanId}>{linkFor(s.spanId, "Fallback ran:")}</div>
            ))}
          </div>
        ) : null}

        {span.error ? (
          <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-xs">
            <div className="font-semibold text-destructive">
              {span.error.type ?? "Error"}
              {span.error.code ? ` · ${span.error.code}` : ""}
            </div>
            <div className="mt-1 whitespace-pre-wrap break-words">{span.error.message}</div>
            {span.error.stack ? (
              <div className="mt-2">
                <button
                  type="button"
                  className="text-[11px] text-muted-foreground hover:text-foreground"
                  onClick={() => setStackOpen((v) => !v)}
                >
                  {stackOpen ? "Hide stack trace" : "Show stack trace"}
                </button>
                {stackOpen ? (
                  <pre className="mt-1 max-h-64 overflow-auto whitespace-pre-wrap rounded bg-zinc-950 p-2 font-mono text-[10px] text-zinc-100">
                    {span.error.stack}
                  </pre>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}

        {Object.keys(span.metadata ?? {}).length ? (
          <JsonInspector title="Metadata" value={span.metadata} />
        ) : null}

        {span.hasPayload ? (
          <PayloadPanel
            key={span.spanId}
            canView={canViewPayloads}
            label="Show input & output"
            load={() => apiClient.getTraceSpanPayload(accessToken, span.spanId)}
          />
        ) : (
          <p className="text-xs text-muted-foreground">No input/output captured for this stage.</p>
        )}
      </CardContent>
    </Card>
  );
}

export function ExecutionDetail({
  data,
  accessToken,
}: {
  data: TraceExecutionDetail;
  accessToken: string;
}) {
  const { execution, spans } = data;
  const tree = useMemo(() => buildTree(spans), [spans]);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<string | null>(
    spans.find((s) => s.status === "FAILED" || s.status === "TIMEOUT")?.spanId ?? spans[0]?.spanId ?? null,
  );
  const rows = useMemo(() => flatten(tree, collapsed), [tree, collapsed]);

  const t0 = Math.min(
    new Date(execution.startedAt).getTime(),
    ...spans.map((s) => new Date(s.startedAt).getTime()),
  );
  const tEnd = Math.max(
    execution.completedAt ? new Date(execution.completedAt).getTime() : t0,
    ...spans.map((s) => (s.completedAt ? new Date(s.completedAt).getTime() : new Date(s.startedAt).getTime())),
    t0 + 1,
  );
  const total = tEnd - t0;
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const selectedSpan = spans.find((s) => s.spanId === selected) ?? null;

  const toggle = (id: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="font-mono text-sm">{execution.executionId}</span>
              <CopyButton text={execution.executionId} />
              <StatusBadge status={execution.status} />
            </div>
            <Link href="/observability/executions" className="text-xs text-muted-foreground hover:text-foreground">
              ← All executions
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-6">
            <Field label="Operation">{operationLabel(execution.operation)}</Field>
            <Field label="User">
              {execution.user ? (
                <Link href={`/users/${execution.user.id}`} className="hover:underline">
                  {execution.user.displayName || execution.user.email || execution.user.id}
                </Link>
              ) : (
                "—"
              )}
            </Field>
            <Field label="Started">{formatTimestamp(execution.startedAt)}</Field>
            <Field label="Duration">{formatDuration(execution.durationMs)}</Field>
            <Field label="HTTP">
              {execution.httpStatus ?? "—"} {execution.route ? <span className="text-muted-foreground">{execution.route}</span> : null}
            </Field>
            <Field label="Client">
              {execution.source ?? "—"}
              {execution.appVersion ? ` ${execution.appVersion}` : ""}
            </Field>
            <Field label="Models">
              <span className="font-mono text-xs">{execution.models.join(", ") || "—"}</span>
            </Field>
            <Field label="Services">{execution.services.join(", ") || "—"}</Field>
            <Field label="Tokens">
              <TokensLabel tokens={execution.tokens} />
            </Field>
            <Field label="Est. cost">
              <CostLabel cost={execution.cost} />
            </Field>
            <Field label="Stages">
              {execution.childCount}
              {execution.failedChildCount ? ` · ${execution.failedChildCount} failed` : ""}
              {execution.fallbackCount ? ` · ${execution.fallbackCount} fallback` : ""}
            </Field>
            <Field label="Correlation">
              <span className="font-mono text-xs">{execution.correlationId}</span>
            </Field>
          </div>
          {execution.errorSummary ? (
            <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
              {execution.errorSummary}
            </div>
          ) : null}
          <p className="text-[11px] text-muted-foreground">
            Costs are estimates from versioned list prices, not billed amounts. Stage timestamps come from the
            backend and AI service clocks.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Timeline</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {rows.length === 0 ? (
            <p className="px-5 pb-5 text-sm text-muted-foreground">
              No stages were recorded for this execution{execution.status === "RUNNING" ? " yet" : ""}.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <div className="min-w-[900px]">
                <div className="flex border-b border-border text-[10px] text-muted-foreground">
                  <div className="w-[360px] shrink-0 px-5 py-1">Stage</div>
                  <div className="relative flex-1 py-1 pr-5">
                    {ticks.map((tick) => (
                      <span
                        key={tick}
                        className="absolute -translate-x-1/2"
                        style={{ left: `${tick * 100}%` }}
                      >
                        {formatDuration(total * tick)}
                      </span>
                    ))}
                    &nbsp;
                  </div>
                </div>
                {rows.map((node) => {
                  const span = node.span;
                  const start = new Date(span.startedAt).getTime() - t0;
                  const duration = span.durationMs ?? 0;
                  const left = (start / total) * 100;
                  const width = Math.max((duration / total) * 100, 0.4);
                  const failed = span.status === "FAILED" || span.status === "TIMEOUT";
                  return (
                    <div
                      key={span.spanId}
                      className={cn(
                        "flex cursor-pointer items-center border-b border-border/50 text-xs hover:bg-muted/40",
                        selected === span.spanId && "bg-muted/60",
                      )}
                      onClick={() => setSelected(span.spanId)}
                    >
                      <div
                        className="flex w-[360px] shrink-0 items-center gap-1 py-1.5 pr-2"
                        style={{ paddingLeft: 12 + node.depth * 14 }}
                      >
                        {node.children.length ? (
                          <button
                            type="button"
                            className="text-muted-foreground"
                            onClick={(event) => {
                              event.stopPropagation();
                              toggle(span.spanId);
                            }}
                          >
                            {collapsed.has(span.spanId) ? (
                              <ChevronRight className="h-3 w-3" />
                            ) : (
                              <ChevronDown className="h-3 w-3" />
                            )}
                          </button>
                        ) : (
                          <span className="w-3" />
                        )}
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ background: SPAN_TYPE_COLORS[span.type] }}
                        />
                        <span className={cn("truncate font-mono", failed && "text-destructive")} title={span.name}>
                          {span.name}
                        </span>
                        {span.model ? (
                          <span className="shrink-0 font-mono text-[10px] text-muted-foreground">{span.model}</span>
                        ) : null}
                        {span.status !== "COMPLETED" ? <StatusBadge status={span.status} className="shrink-0" /> : null}
                      </div>
                      <div className="relative h-6 flex-1 pr-5">
                        <div
                          className={cn("absolute top-1.5 h-3 rounded-sm", failed && "ring-2 ring-destructive")}
                          style={{
                            left: `${left}%`,
                            width: `${width}%`,
                            background: SPAN_TYPE_COLORS[span.type],
                            opacity: span.status === "RETRIED" ? 0.45 : 0.85,
                          }}
                          title={`${span.name} · ${formatDuration(span.durationMs)}`}
                        />
                        <span
                          className="absolute top-1 whitespace-nowrap pl-1 text-[10px] text-muted-foreground"
                          style={{ left: `${Math.min(left + width, 92)}%` }}
                        >
                          {formatDuration(span.durationMs)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          <div className="flex flex-wrap gap-3 px-5 py-3 text-[10px] text-muted-foreground">
            {Object.entries(SPAN_TYPE_LABELS).map(([type, label]) => (
              <span key={type} className="flex items-center gap-1">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: SPAN_TYPE_COLORS[type as keyof typeof SPAN_TYPE_COLORS] }}
                />
                {label}
              </span>
            ))}
          </div>
        </CardContent>
      </Card>

      {selectedSpan ? (
        <SpanPanel
          span={selectedSpan}
          spans={spans}
          accessToken={accessToken}
          canViewPayloads={data.canViewPayloads}
          onSelect={setSelected}
        />
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Request & response</CardTitle>
        </CardHeader>
        <CardContent>
          {execution.hasInput || execution.hasOutput ? (
            <PayloadPanel
              canView={data.canViewPayloads}
              label="Show request & response"
              load={() => apiClient.getTraceExecutionPayload(accessToken, execution.executionId)}
            />
          ) : (
            <p className="text-xs text-muted-foreground">No request or response payload was captured.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

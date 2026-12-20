import Link from "next/link";
import { apiClient } from "@/lib/api-client";
import { loadAdmin, requireAdminSession } from "@/lib/load-admin";
import { Header } from "@/components/layout/header";
import { PageMotion } from "@/components/motion/page-motion";
import { ErrorBanner } from "@/components/shared/error-banner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CostLabel,
  OPERATION_LABELS,
  ObservabilityTabs,
  RANGE_PRESETS,
  StatusBadge,
  TokensLabel,
  formatDuration,
  formatTimestamp,
  operationLabel,
  rangeFromPreset,
} from "@/components/observability/shared";

type Params = {
  cursor?: string;
  userId?: string;
  email?: string;
  executionId?: string;
  operation?: string;
  service?: string;
  model?: string;
  status?: string;
  failedOnly?: string;
  range?: string;
};

const STATUSES = ["COMPLETED", "PARTIAL", "FAILED", "TIMEOUT", "CANCELLED", "RUNNING"];
const selectClass =
  "h-9 rounded-md border border-input bg-background/60 px-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40";

export default async function ObservabilityExecutionsPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const session = await requireAdminSession();
  const params = await searchParams;
  const range = params.range === "all" ? null : rangeFromPreset(params.range ?? "7d");

  const loaded = await loadAdmin(() =>
    apiClient.listTraceExecutions(session.accessToken, {
      cursor: params.cursor,
      limit: 30,
      userId: params.userId,
      email: params.email,
      executionId: params.executionId,
      operation: params.operation,
      service: params.service,
      model: params.model,
      status: params.status,
      failedOnly: params.failedOnly === "1",
      from: range?.from,
      to: range?.to,
    }),
  );

  const nextHref = (cursor: string) => {
    const qs = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (key !== "cursor" && value) qs.set(key, value);
    }
    qs.set("cursor", cursor);
    return `/observability/executions?${qs}`;
  };

  return (
    <>
      <Header title="AI Observability" description="Search and inspect individual AI executions." />
      <ObservabilityTabs active="executions" />
      <PageMotion>
        <div className="space-y-4 p-6">
          <form className="flex flex-wrap items-end gap-2" action="/observability/executions" method="get">
            <Input name="executionId" placeholder="HAI-… execution ID" defaultValue={params.executionId} className="w-56" />
            <Input name="email" placeholder="User email (exact)" defaultValue={params.email} className="w-52" />
            <Input name="userId" placeholder="User ID" defaultValue={params.userId} className="w-48" />
            <select name="operation" defaultValue={params.operation ?? ""} className={selectClass}>
              <option value="">All operations</option>
              {Object.entries(OPERATION_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
            <select name="status" defaultValue={params.status ?? ""} className={selectClass}>
              <option value="">Any status</option>
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
            <Input name="model" placeholder="Model" defaultValue={params.model} className="w-36" />
            <Input name="service" placeholder="Service (openai, firecrawl…)" defaultValue={params.service} className="w-48" />
            <select name="range" defaultValue={params.range ?? "7d"} className={selectClass}>
              {RANGE_PRESETS.map((preset) => (
                <option key={preset.key} value={preset.key}>
                  Last {preset.label}
                </option>
              ))}
              <option value="all">All retained</option>
            </select>
            <label className="flex h-9 items-center gap-2 px-1 text-sm text-muted-foreground">
              <input type="checkbox" name="failedOnly" value="1" defaultChecked={params.failedOnly === "1"} />
              Failed only
            </label>
            <Button type="submit" size="sm">
              Filter
            </Button>
            <Link href="/observability/executions" className="px-2 text-xs text-muted-foreground hover:text-foreground">
              Reset
            </Link>
          </form>

          {!loaded.ok ? (
            <ErrorBanner message={loaded.error} />
          ) : (
            <Card>
              <CardContent className="overflow-x-auto p-0">
                <table className="w-full min-w-[1000px] text-sm">
                  <thead className="text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <tr className="border-b border-border">
                      <th className="px-5 py-2 font-medium">Execution</th>
                      <th className="px-3 py-2 font-medium">Operation</th>
                      <th className="px-3 py-2 font-medium">User</th>
                      <th className="px-3 py-2 font-medium">Status</th>
                      <th className="px-3 py-2 text-right font-medium">Duration</th>
                      <th className="px-3 py-2 font-medium">Models</th>
                      <th className="px-3 py-2 text-right font-medium">Stages</th>
                      <th className="px-3 py-2 text-right font-medium">Tokens</th>
                      <th className="px-5 py-2 text-right font-medium">Est. cost</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loaded.data.items.map((row) => (
                      <tr key={row.executionId} className="border-b border-border/60 last:border-0 hover:bg-muted/30">
                        <td className="px-5 py-2">
                          <Link
                            href={`/observability/executions/${row.executionId}`}
                            className="font-mono text-xs text-success hover:underline"
                          >
                            {row.executionId}
                          </Link>
                          <div className="text-[11px] text-muted-foreground">{formatTimestamp(row.startedAt)}</div>
                        </td>
                        <td className="px-3 py-2">
                          {operationLabel(row.operation)}
                          {row.source ? (
                            <div className="text-[11px] text-muted-foreground">
                              {row.source}
                              {row.appVersion ? ` ${row.appVersion}` : ""}
                            </div>
                          ) : null}
                        </td>
                        <td className="px-3 py-2 text-xs">
                          {row.user ? (
                            <Link href={`/users/${row.user.id}`} className="hover:underline">
                              {row.user.displayName || row.user.email || row.user.id.slice(-8)}
                              {row.user.email && row.user.displayName ? (
                                <div className="text-[11px] text-muted-foreground">{row.user.email}</div>
                              ) : null}
                            </Link>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          <StatusBadge status={row.status} />
                          {row.errorSummary ? (
                            <div className="mt-1 max-w-[220px] truncate text-[11px] text-destructive" title={row.errorSummary}>
                              {row.errorSummary}
                            </div>
                          ) : null}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatDuration(row.durationMs)}</td>
                        <td className="px-3 py-2 font-mono text-[11px]">{row.models.join(", ") || "—"}</td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {row.childCount}
                          {row.failedChildCount > 0 ? (
                            <span className="ml-1 text-[11px] text-destructive">{row.failedChildCount} failed</span>
                          ) : null}
                          {row.fallbackCount > 0 ? (
                            <span className="ml-1 text-[11px] text-warning">{row.fallbackCount} fallback</span>
                          ) : null}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          <TokensLabel tokens={row.tokens} />
                        </td>
                        <td className="px-5 py-2 text-right tabular-nums">
                          <CostLabel cost={row.cost} />
                        </td>
                      </tr>
                    ))}
                    {loaded.data.items.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="px-5 py-10 text-center text-muted-foreground">
                          No executions match these filters.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}

          {loaded.ok && (params.cursor || loaded.data.nextCursor) ? (
            <div className="flex justify-end gap-2">
              {params.cursor ? (
                <Link
                  href={nextHref("").replace(/[?&]cursor=$/, "")}
                  className="rounded-md border border-border px-3 py-1.5 text-xs hover:bg-muted/40"
                >
                  Back to newest
                </Link>
              ) : null}
              {loaded.data.nextCursor ? (
                <Link
                  href={nextHref(loaded.data.nextCursor)}
                  className="rounded-md border border-border px-3 py-1.5 text-xs hover:bg-muted/40"
                >
                  Older →
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>
      </PageMotion>
    </>
  );
}

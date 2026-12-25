"use client";

import Link from "next/link";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TraceOverview } from "@/types/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDuration, formatUsd, operationLabel } from "./shared";

const tooltipStyle = {
  contentStyle: {
    background: "#ffffff",
    border: "1px solid #e4e4e7",
    borderRadius: 8,
    boxShadow: "0 8px 24px rgba(24,24,27,0.08)",
  },
  labelStyle: { color: "#71717a" },
};

const axisTick = { fill: "#71717a", fontSize: 11 };

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card>
      <CardContent className="p-5">
        <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
        <p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p>
        {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
      </CardContent>
    </Card>
  );
}

export function ObservabilityOverview({
  data,
  aggregateOnly = false,
}: {
  data: TraceOverview;
  aggregateOnly?: boolean;
}) {
  const t = data.totals;
  const failedTotal = t.failed + t.timeout + t.partial + t.cancelled;
  const series = data.series.map((row) => ({
    ...row,
    label: data.range.bucket === "hour" ? row.bucket.slice(11, 16) : row.bucket.slice(5),
  }));

  return (
    <div className="space-y-6">
      {!data.tracing.enabled ? (
        <div className="rounded-md border border-warning/40 bg-warning/10 px-4 py-3 text-sm text-warning">
          AI tracing is disabled (AI_TRACING_ENABLED=false). Existing records are shown; no new executions are recorded.
        </div>
      ) : null}
      {data.tracing.writer.dropped > 0 || data.tracing.writer.failures > 0 ? (
        <div className="rounded-md border border-border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
          Trace writer since last restart: {data.tracing.writer.written.toLocaleString()} written,{" "}
          {data.tracing.writer.failures} write failures, {data.tracing.writer.dropped} records dropped.
          {data.tracing.writer.lastError ? ` Last error: ${data.tracing.writer.lastError}` : ""}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Executions"
          value={t.executions.toLocaleString()}
          hint={`${t.running} running · ${failedTotal} not fully successful`}
        />
        <Stat
          label="Success rate"
          value={t.successRate === null ? "—" : `${(t.successRate * 100).toFixed(1)}%`}
          hint={`${t.failed} failed · ${t.partial} partial · ${t.timeout} timeout · ${t.cancelled} cancelled`}
        />
        <Stat
          label="Latency"
          value={formatDuration(t.p50DurationMs)}
          hint={`p50 · p95 ${formatDuration(t.p95DurationMs)} · avg ${formatDuration(t.avgDurationMs)}`}
        />
        <Stat
          label="Estimated model cost"
          value={`~${formatUsd(t.estimatedCostUsd)}`}
          hint={`List-price estimate, not billed · ${t.executionsWithUnknownCost} executions with unknown cost`}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Input tokens" value={t.tokens.input.toLocaleString()} hint="Provider-reported where available" />
        <Stat label="Output tokens" value={t.tokens.output.toLocaleString()} />
        <Stat
          label="Total tokens"
          value={t.tokens.total.toLocaleString()}
          hint={
            t.tokens.executionsWithEstimatedTokens > 0
              ? `${t.tokens.executionsWithEstimatedTokens} executions include estimated counts`
              : "All counts provider-reported"
          }
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Executions & failures</CardTitle>
            <CardDescription>Per {data.range.bucket}</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            {series.length === 0 ? (
              <p className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No executions in this range.
              </p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={series}>
                  <defs>
                    <linearGradient id="obs-exec" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0d9488" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#0d9488" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#e4e4e7" vertical={false} />
                  <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} width={32} />
                  <Tooltip {...tooltipStyle} />
                  <Area type="monotone" dataKey="executions" name="Executions" stroke="#0d9488" fill="url(#obs-exec)" />
                  <Area type="monotone" dataKey="failed" name="Not successful" stroke="#dc2626" fill="transparent" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Estimated cost</CardTitle>
            <CardDescription>List-price estimate per {data.range.bucket} (USD)</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            {series.length === 0 ? (
              <p className="flex h-full items-center justify-center text-sm text-muted-foreground">No data.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={series}>
                  <CartesianGrid stroke="#e4e4e7" vertical={false} />
                  <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} />
                  <YAxis tick={axisTick} axisLine={false} tickLine={false} width={48} />
                  <Tooltip {...tooltipStyle} formatter={(value) => formatUsd(Number(value))} />
                  <Bar dataKey="estimatedCostUsd" name="Est. cost" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>By operation</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wider text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="px-5 py-2 font-medium">Operation</th>
                  <th className="px-3 py-2 text-right font-medium">Runs</th>
                  <th className="px-3 py-2 text-right font-medium">Failure</th>
                  <th className="px-3 py-2 text-right font-medium">Avg</th>
                  <th className="px-5 py-2 text-right font-medium">Est. cost</th>
                </tr>
              </thead>
              <tbody>
                {data.byOperation.map((row) => (
                  <tr key={row.operation} className="border-b border-border/60 last:border-0">
                    <td className="px-5 py-2">
                      {aggregateOnly ? (
                        operationLabel(row.operation)
                      ) : (
                        <Link
                          className="hover:underline"
                          href={`/observability/executions?operation=${encodeURIComponent(row.operation)}`}
                        >
                          {operationLabel(row.operation)}
                        </Link>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{row.count}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{(row.failureRate * 100).toFixed(1)}%</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatDuration(row.avgDurationMs)}</td>
                    <td className="px-5 py-2 text-right tabular-nums">~{formatUsd(row.estimatedCostUsd)}</td>
                  </tr>
                ))}
                {data.byOperation.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-6 text-center text-muted-foreground">
                      No executions yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>By model</CardTitle>
            <CardDescription>Individual model calls (attempts, retries and fallbacks counted separately)</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wider text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="px-5 py-2 font-medium">Model</th>
                  <th className="px-3 py-2 text-right font-medium">Calls</th>
                  <th className="px-3 py-2 text-right font-medium">Failed</th>
                  <th className="px-3 py-2 text-right font-medium">Tokens in/out</th>
                  <th className="px-5 py-2 text-right font-medium">Est. cost</th>
                </tr>
              </thead>
              <tbody>
                {data.byModel.map((row) => (
                  <tr key={row.model} className="border-b border-border/60 last:border-0">
                    <td className="px-5 py-2 font-mono text-xs">
                      {aggregateOnly ? (
                        row.model
                      ) : (
                        <Link className="hover:underline" href={`/observability/executions?model=${encodeURIComponent(row.model)}`}>
                          {row.model}
                        </Link>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{row.calls}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{row.failed}</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {row.inputTokens.toLocaleString()} / {row.outputTokens.toLocaleString()}
                    </td>
                    <td className="px-5 py-2 text-right tabular-nums">
                      ~{formatUsd(row.estimatedCostUsd)}
                      {row.callsWithUnknownCost > 0 ? (
                        <span className="ml-1 text-[10px] text-warning">{row.callsWithUnknownCost} unknown</span>
                      ) : null}
                    </td>
                  </tr>
                ))}
                {data.byModel.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-6 text-center text-muted-foreground">
                      No model calls recorded.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>External services</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wider text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="px-5 py-2 font-medium">Service</th>
                  <th className="px-3 py-2 text-right font-medium">Calls</th>
                  <th className="px-3 py-2 text-right font-medium">Failed</th>
                  <th className="px-3 py-2 text-right font-medium">Retried</th>
                  <th className="px-5 py-2 text-right font-medium">Avg</th>
                </tr>
              </thead>
              <tbody>
                {data.byService.map((row) => (
                  <tr key={row.service} className="border-b border-border/60 last:border-0">
                    <td className="px-5 py-2">{row.service}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{row.calls}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{row.failed}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{row.retried}</td>
                    <td className="px-5 py-2 text-right tabular-nums">{formatDuration(row.avgDurationMs)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top failures</CardTitle>
            <CardDescription>
              <Link href="/observability/failures" className="hover:underline">
                See all grouped failures →
              </Link>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.topFailures.length === 0 ? (
              <p className="text-sm text-muted-foreground">No failures in this range.</p>
            ) : (
              data.topFailures.map((group) => (
                <div key={group.key} className="rounded-md border border-border p-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs">{group.stage}</span>
                    <span className="text-xs tabular-nums text-muted-foreground">{group.count}×</span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                    <span className="font-medium text-destructive">{group.errorType}</span> · {group.message}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

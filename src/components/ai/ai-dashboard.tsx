"use client";

import Link from "next/link";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AI_FEATURE_LABELS, type AiOverview } from "@/types/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatRelative } from "@/lib/utils";

function money(value: number) {
  if (value > 0 && value < 0.01) return `$${value.toFixed(4)}`;
  return `$${value.toFixed(2)}`;
}

function tokens(value: number) {
  return value.toLocaleString();
}

export function AiDashboard({ data, aggregateOnly = false }: { data: AiOverview; aggregateOnly?: boolean }) {
  const chartData = data.byDay ?? [];
  const features = data.byFeatureStats?.length
    ? data.byFeatureStats
    : Object.entries(data.byFeature ?? {})
        .filter(([, count]) => count > 0)
        .map(([feature, count]) => ({
          feature: feature as keyof typeof AI_FEATURE_LABELS,
          count,
          promptTokens: 0,
          completionTokens: 0,
          totalTokens: 0,
          estimatedCostUsd: 0,
        }));

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Est. spend (all time)",
            value: money(data.estimatedCostUsd ?? 0),
            hint: `${tokens(data.totalTokens)} tokens · ${data.total} calls`,
          },
          {
            label: "Today",
            value: money(data.todayCostUsd ?? 0),
            hint: `${tokens(data.todayTokens ?? 0)} tokens · ${data.today} calls`,
          },
          {
            label: "This week",
            value: money(data.weekCostUsd ?? 0),
            hint: `${tokens(data.weekTokens ?? 0)} tokens · ${data.thisWeek} calls`,
          },
          {
            label: "Avg / call",
            value: tokens(data.avgTokensPerCall ?? 0),
            hint: `${tokens(data.promptTokens ?? 0)} in · ${tokens(data.completionTokens ?? 0)} out`,
          },
        ].map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-5">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">{stat.label}</p>
              <p className="mt-2 text-3xl font-semibold tracking-tight">{stat.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{stat.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Failed calls", value: data.failed, hint: `${data.failureRate}% failure rate` },
          {
            label: "Prompt tokens",
            value: tokens(data.promptTokens ?? 0),
            hint: "Billed as model input",
          },
          {
            label: "Completion tokens",
            value: tokens(data.completionTokens ?? 0),
            hint: "Billed as model output",
          },
        ].map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-5">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">{stat.label}</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight">{stat.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{stat.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tokens & estimated spend</CardTitle>
          <CardDescription>
            Last 14 days — use this to size OpenAI credits and plan renewals
          </CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          {data.total === 0 ? (
            <p className="flex h-full items-center justify-center text-sm text-muted-foreground">
              No AI calls yet.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="ai-tokens" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0d9488" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#0d9488" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="ai-cost" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0284c7" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#0284c7" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#e4e4e7" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fill: "#71717a", fontSize: 11 }}
                  tickFormatter={(v) => String(v).slice(5)}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="tokens"
                  allowDecimals={false}
                  tick={{ fill: "#71717a", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={40}
                />
                <YAxis
                  yAxisId="cost"
                  orientation="right"
                  tick={{ fill: "#71717a", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                  tickFormatter={(v) => `$${Number(v).toFixed(2)}`}
                />
                <Tooltip
                  contentStyle={{
                    background: "#ffffff",
                    border: "1px solid #e4e4e7",
                    borderRadius: 8,
                    boxShadow: "0 8px 24px rgba(24,24,27,0.08)",
                  }}
                  formatter={(value, name) => {
                    const n = typeof value === "number" ? value : Number(value ?? 0);
                    if (name === "estimatedCostUsd") return [money(n), "Est. cost"];
                    if (name === "tokens") return [tokens(n), "Tokens"];
                    return [n, "Calls"];
                  }}
                />
                <Area
                  yAxisId="tokens"
                  type="monotone"
                  dataKey="tokens"
                  name="tokens"
                  stroke="#0d9488"
                  fill="url(#ai-tokens)"
                  strokeWidth={2}
                />
                <Area
                  yAxisId="cost"
                  type="monotone"
                  dataKey="estimatedCostUsd"
                  name="estimatedCostUsd"
                  stroke="#0284c7"
                  fill="url(#ai-cost)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>By model</CardTitle>
            <CardDescription>Where OpenAI credits are going</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {(data.byModel ?? []).length === 0 ? (
              <p className="px-6 py-8 text-sm text-muted-foreground">No metered model usage yet.</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-y border-border text-left text-xs text-muted-foreground">
                    <th className="px-6 py-2 font-medium">Model</th>
                    <th className="px-4 py-2 font-medium">Calls</th>
                    <th className="px-4 py-2 font-medium">Tokens</th>
                    <th className="px-6 py-2 font-medium">Est. cost</th>
                  </tr>
                </thead>
                <tbody>
                  {data.byModel.map((row) => (
                    <tr key={row.model} className="border-b border-border last:border-0">
                      <td className="px-6 py-3">
                        <p className="font-medium">{row.label}</p>
                        <p className="text-xs text-muted-foreground">{row.model}</p>
                      </td>
                      <td className="px-4 py-3">{row.count}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {tokens(row.totalTokens)}
                        <span className="mt-0.5 block text-[11px]">
                          {tokens(row.promptTokens)} in / {tokens(row.completionTokens)} out
                        </span>
                      </td>
                      <td className="px-6 py-3 font-medium">{money(row.estimatedCostUsd)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>By feature</CardTitle>
            <CardDescription>Product surfaces driving usage</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {features.length === 0 ? (
              <p className="text-sm text-muted-foreground">No feature usage yet.</p>
            ) : (
              features.map((row) => {
                const pct = data.totalTokens
                  ? Math.round((row.totalTokens / data.totalTokens) * 100)
                  : data.total
                    ? Math.round((row.count / data.total) * 100)
                    : 0;
                return (
                  <div key={row.feature}>
                    <div className="mb-1 flex justify-between gap-3 text-sm">
                      <span>{AI_FEATURE_LABELS[row.feature] ?? row.feature}</span>
                      <span className="text-right text-muted-foreground">
                        {row.count} calls · {tokens(row.totalTokens)} tok · {money(row.estimatedCostUsd)}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full bg-gradient-to-r from-success/70 to-success"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              <Badge variant="success">success: {data.byStatus.success ?? data.byStatus.completed}</Badge>
              <Badge variant="destructive">failed: {data.byStatus.failed}</Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {aggregateOnly ? null : (
      <>
      <Card>
        <CardHeader>
          <CardTitle>Top spenders</CardTitle>
          <CardDescription>
            Ranked by estimated OpenAI cost — useful for credit allocation and suspension review
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {data.topUsers.length === 0 ? (
            <p className="px-6 py-8 text-sm text-muted-foreground">No AI calls yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-y border-border text-left text-xs text-muted-foreground">
                    <th className="px-6 py-2 font-medium">User</th>
                    <th className="px-4 py-2 font-medium">Plan</th>
                    <th className="px-4 py-2 font-medium">Calls</th>
                    <th className="px-4 py-2 font-medium">Tokens</th>
                    <th className="px-4 py-2 font-medium">Today</th>
                    <th className="px-6 py-2 font-medium">Est. cost</th>
                  </tr>
                </thead>
                <tbody>
                  {data.topUsers.map((u, i) => (
                    <tr key={u.userId} className="border-b border-border last:border-0 hover:bg-muted/40">
                      <td className="px-6 py-3">
                        <Link href={`/users/${u.userId}`} className="font-medium hover:underline">
                          <span className="mr-2 text-muted-foreground">{i + 1}.</span>
                          {u.displayName ?? u.email ?? u.userId.slice(0, 8)}
                        </Link>
                        {u.email && u.displayName ? (
                          <p className="pl-5 text-xs text-muted-foreground">{u.email}</p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 capitalize text-muted-foreground">{u.plan}</td>
                      <td className="px-4 py-3">{u.count}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {tokens(u.totalTokens)}
                        <span className="mt-0.5 block text-[11px]">
                          {tokens(u.promptTokens)} in / {tokens(u.completionTokens)} out
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {tokens(u.todayTokens)} · {money(u.todayCostUsd)}
                      </td>
                      <td className="px-6 py-3 font-medium">{money(u.estimatedCostUsd)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent calls</CardTitle>
          <CardDescription>Live feed with model and estimated cost per request</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {data.recentCalls.length === 0 ? (
            <p className="px-6 py-8 text-sm text-muted-foreground">No AI calls yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-y border-border text-left text-xs text-muted-foreground">
                    <th className="px-6 py-2 font-medium">User</th>
                    <th className="px-4 py-2 font-medium">Feature</th>
                    <th className="px-4 py-2 font-medium">Model</th>
                    <th className="px-4 py-2 font-medium">Status</th>
                    <th className="px-4 py-2 font-medium">Tokens</th>
                    <th className="px-4 py-2 font-medium">Est. cost</th>
                    <th className="px-4 py-2 font-medium">Latency</th>
                    <th className="px-6 py-2 font-medium">When</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentCalls.map((call) => (
                    <tr key={call.id} className="border-b border-border last:border-0 hover:bg-muted/40">
                      <td className="px-6 py-3">
                        <Link href={`/users/${call.userId}`} className="font-medium hover:underline">
                          {call.displayName ?? call.email ?? call.userId.slice(0, 8)}
                        </Link>
                      </td>
                      <td className="px-4 py-3">{AI_FEATURE_LABELS[call.feature]}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {call.modelLabel ?? call.model ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={call.status === "failed" ? "destructive" : "success"}>
                          {call.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {call.totalTokens != null ? tokens(call.totalTokens) : "—"}
                        {call.promptTokens != null || call.completionTokens != null ? (
                          <span className="mt-0.5 block text-[11px]">
                            {tokens(call.promptTokens ?? 0)} / {tokens(call.completionTokens ?? 0)}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {call.estimatedCostUsd != null && call.estimatedCostUsd > 0
                          ? money(call.estimatedCostUsd)
                          : call.totalTokens
                            ? money(0)
                            : "—"}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{call.latencyMs} ms</td>
                      <td className="px-6 py-3 text-muted-foreground">
                        {formatRelative(call.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
      </>
      )}

      {(data.pricing?.length ?? 0) > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Planning rates</CardTitle>
            <CardDescription>
              Estimated USD uses current OpenAI list prices (per 1M tokens). Adjust credits against
              today/week spend above.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {data.pricing.map((rate) => (
                <div key={rate.model} className="rounded-lg border border-border bg-muted/30 p-3 text-sm">
                  <p className="font-medium">{rate.label}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{rate.model}</p>
                  <p className="mt-2 text-muted-foreground">
                    In ${rate.inputPerMTok} · Out ${rate.outputPerMTok}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

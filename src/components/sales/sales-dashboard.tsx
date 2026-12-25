"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SalesBillingDuration, SalesOverview } from "@/types/api";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const DEFAULT_USD_INR = 85;
const RATE_KEY = "haaya.sales.usdInr";

const DURATION_LABELS: Record<SalesBillingDuration, string> = {
  monthly: "Monthly",
  quarterly: "3 months",
  six_month: "6 months",
  yearly: "Yearly",
};

const STATUS_LABELS: Record<keyof SalesOverview["statusBreakdown"], string> = {
  active: "Active",
  grace_period: "Grace period",
  billing_retry: "Billing retry",
  expired: "Expired",
  revoked: "Refunded / revoked",
};

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const inrPrecise = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });

function formatInr(value: number) {
  return Math.abs(value) < 100 ? inrPrecise.format(value) : inr.format(value);
}

function formatPct(value: number | null) {
  return value === null ? "—" : `${(value * 100).toFixed(1)}%`;
}

const tooltipStyle = {
  background: "#ffffff",
  border: "1px solid #e4e4e7",
  borderRadius: 8,
  boxShadow: "0 8px 24px rgba(24,24,27,0.08)",
};

export function SalesDashboard({
  data,
  aggregateOnly = false,
}: {
  data: SalesOverview;
  aggregateOnly?: boolean;
}) {
  const [rate, setRate] = useState(DEFAULT_USD_INR);
  const [rateInput, setRateInput] = useState(String(DEFAULT_USD_INR));

  useEffect(() => {
    const saved = Number(window.localStorage.getItem(RATE_KEY));
    if (saved > 0) {
      setRate(saved);
      setRateInput(String(saved));
    }
  }, []);

  const updateRate = (value: string) => {
    setRateInput(value);
    const next = Number(value);
    if (!(next > 0)) return;
    setRate(next);
    window.localStorage.setItem(RATE_KEY, String(next));
  };

  const m = useMemo(() => {
    const { totals, aiCost } = data;
    const aiLast30Inr = aiCost.last30Usd * rate;
    const aiAllTimeInr = aiCost.allTimeUsd * rate;
    const monthlyProfit = totals.mrrInr - aiLast30Inr;
    const grossProfit = totals.grossRevenueInr - aiAllTimeInr;
    return {
      aiLast30Inr,
      aiAllTimeInr,
      aiPremiumLast30Inr: aiCost.last30PremiumUsd * rate,
      aiFreeLast30Inr: aiCost.last30FreeUsd * rate,
      perPremiumInr: aiCost.perPremiumUserLast30Usd * rate,
      perFreeInr: aiCost.perFreeUserLast30Usd * rate,
      monthlyProfit,
      monthlyMargin: totals.mrrInr > 0 ? monthlyProfit / totals.mrrInr : null,
      grossProfit,
      grossMargin: totals.grossRevenueInr > 0 ? grossProfit / totals.grossRevenueInr : null,
      coverage: aiLast30Inr > 0 ? totals.mrrInr / aiLast30Inr : null,
      shortfall: Math.max(0, aiLast30Inr - totals.mrrInr),
    };
  }, [data, rate]);

  const dailyRevenue = data.totals.mrrInr / 30;
  const series = data.series.map((d) => ({
    date: d.date,
    newSubscriptions: d.newSubscriptions,
    aiCostInr: Math.round(d.aiCostUsd * rate * 100) / 100,
    revenueInr: Math.round(dailyRevenue * 100) / 100,
  }));
  const subsSeries = data.series.map((d) => ({ date: d.date, count: d.newSubscriptions }));

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-end md:justify-between">
          <div className="space-y-2">
            <Label htmlFor="usdInr">USD to INR rate (for AI cost)</Label>
            <Input
              id="usdInr"
              type="number"
              min={1}
              step="0.01"
              className="w-40"
              value={rateInput}
              onChange={(e) => updateRate(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted-foreground">Subscriptions:</span>
            <Link
              href="/sales"
              className={cn(
                "rounded-md border px-3 py-1.5",
                !data.includeSandbox ? "border-success bg-success/10 text-success" : "border-border",
              )}
            >
              Production only
            </Link>
            <Link
              href="/sales?sandbox=1"
              className={cn(
                "rounded-md border px-3 py-1.5",
                data.includeSandbox ? "border-success bg-success/10 text-success" : "border-border",
              )}
            >
              Include sandbox / TestFlight
            </Link>
          </div>
        </CardContent>
      </Card>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Revenue</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            label="Premium subscribers"
            value={data.totals.activeSubscribers}
            hint={`${data.totals.newSubscriptionsLast30} new in 30 days`}
            series={subsSeries}
          />
          <KpiCard
            label="Gross revenue"
            value={formatInr(data.totals.grossRevenueInr)}
            hint="Active subscriptions × plan price"
            delay={0.05}
            accent="sky"
          />
          <KpiCard
            label="MRR"
            value={formatInr(data.totals.mrrInr)}
            hint="Monthly recurring revenue"
            delay={0.1}
            accent="violet"
          />
          <KpiCard
            label="ARPU"
            value={formatInr(data.totals.arpuInr)}
            hint="Monthly revenue per Premium user"
            delay={0.15}
          />
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Profit (revenue − AI cost)
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            label="AI cost · 30 days"
            value={formatInr(m.aiLast30Inr)}
            hint={`$${data.aiCost.last30Usd.toFixed(2)} at ₹${rate}/USD`}
            accent="sky"
          />
          <KpiCard
            label="Monthly net profit"
            value={formatInr(m.monthlyProfit)}
            hint={`Margin ${formatPct(m.monthlyMargin)} · MRR − 30-day AI cost`}
            delay={0.05}
            accent="violet"
          />
          <KpiCard
            label="AI cost · all time"
            value={formatInr(m.aiAllTimeInr)}
            hint={`$${data.aiCost.allTimeUsd.toFixed(2)}`}
            delay={0.1}
          />
          <KpiCard
            label="Net after all AI cost"
            value={formatInr(m.grossProfit)}
            hint={`Margin ${formatPct(m.grossMargin)} · gross revenue − all-time AI cost`}
            delay={0.15}
          />
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Working capital</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            label="Monthly AI spend"
            value={formatInr(m.aiLast30Inr)}
            hint="Cash to budget each month, from last 30 days"
          />
          <KpiCard
            label="AI cost per Premium user"
            value={formatInr(m.perPremiumInr)}
            hint={`Per month · ${data.aiCost.premiumUsersWithAi} Premium users used AI`}
            delay={0.05}
            accent="sky"
          />
          <KpiCard
            label="AI cost per Free user"
            value={formatInr(m.perFreeInr)}
            hint={`Per month · ${data.totals.freeUsers} Free users, pure cost`}
            delay={0.1}
            accent="violet"
          />
          <KpiCard
            label="MRR covers AI spend"
            value={m.coverage === null ? "—" : `${m.coverage.toFixed(1)}×`}
            hint={m.shortfall > 0 ? `Shortfall ${formatInr(m.shortfall)} / month` : "No monthly shortfall"}
            delay={0.15}
          />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Daily revenue vs AI cost</CardTitle>
            <CardDescription>Revenue is MRR spread per day; AI cost is the daily estimate in INR</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={series}>
                <CartesianGrid stroke="#e4e4e7" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fill: "#71717a", fontSize: 11 }}
                  tickFormatter={(v) => v.slice(5)}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis tick={{ fill: "#71717a", fontSize: 11 }} axisLine={false} tickLine={false} width={48} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => formatInr(Number(v ?? 0))} />
                <Legend />
                <Bar dataKey="aiCostInr" name="AI cost" fill="#f97316" radius={[4, 4, 0, 0]} />
                <Line type="monotone" dataKey="revenueInr" name="Revenue" stroke="#0d9488" strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>New subscriptions</CardTitle>
            <CardDescription>First-time subscriptions over the last 30 days</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series}>
                <CartesianGrid stroke="#e4e4e7" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fill: "#71717a", fontSize: 11 }}
                  tickFormatter={(v) => v.slice(5)}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis allowDecimals={false} tick={{ fill: "#71717a", fontSize: 11 }} axisLine={false} tickLine={false} width={28} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="newSubscriptions" name="New subscriptions" fill="#0d9488" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Revenue by plan</CardTitle>
            <CardDescription>List price × active subscribers</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-y border-border text-left text-xs text-muted-foreground">
                  <th className="px-6 py-2 font-medium">Plan</th>
                  <th className="px-4 py-2 text-right font-medium">Price</th>
                  <th className="px-4 py-2 text-right font-medium">Subscribers</th>
                  <th className="px-4 py-2 text-right font-medium">Gross revenue</th>
                  <th className="px-4 py-2 text-right font-medium">MRR</th>
                  <th className="px-6 py-2 text-right font-medium">Share</th>
                </tr>
              </thead>
              <tbody>
                {data.plans.map((plan) => (
                  <tr key={plan.billingDuration} className="border-b border-border last:border-0">
                    <td className="px-6 py-3">
                      <p className="font-medium">{DURATION_LABELS[plan.billingDuration]}</p>
                      <p className="text-xs text-muted-foreground">{plan.productId ?? "Legacy product"}</p>
                    </td>
                    <td className="px-4 py-3 text-right">{formatInr(plan.priceInr)}</td>
                    <td className="px-4 py-3 text-right">{plan.subscribers}</td>
                    <td className="px-4 py-3 text-right">{formatInr(plan.grossRevenueInr)}</td>
                    <td className="px-4 py-3 text-right">{formatInr(plan.mrrInr)}</td>
                    <td className="px-6 py-3 text-right text-muted-foreground">
                      {data.totals.grossRevenueInr > 0
                        ? formatPct(plan.grossRevenueInr / data.totals.grossRevenueInr)
                        : "—"}
                    </td>
                  </tr>
                ))}
                <tr className="bg-muted/30 font-medium">
                  <td className="px-6 py-3">Total</td>
                  <td className="px-4 py-3" />
                  <td className="px-4 py-3 text-right">{data.totals.activeSubscribers}</td>
                  <td className="px-4 py-3 text-right">{formatInr(data.totals.grossRevenueInr)}</td>
                  <td className="px-4 py-3 text-right">{formatInr(data.totals.mrrInr)}</td>
                  <td className="px-6 py-3" />
                </tr>
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Subscription status</CardTitle>
            <CardDescription>All App Store subscription records</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {(Object.keys(STATUS_LABELS) as Array<keyof typeof STATUS_LABELS>).map((key) => (
              <div key={key} className="flex items-center justify-between text-sm">
                <span>{STATUS_LABELS[key]}</span>
                <span className="font-medium">{data.statusBreakdown[key]}</span>
              </div>
            ))}
            <div className="border-t border-border pt-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">AI cost, Premium (30d)</span>
                <span>{formatInr(m.aiPremiumLast30Inr)}</span>
              </div>
              <div className="mt-1 flex items-center justify-between">
                <span className="text-muted-foreground">AI cost, Free (30d)</span>
                <span>{formatInr(m.aiFreeLast30Inr)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {aggregateOnly ? null : (
      <Card>
        <CardHeader>
          <CardTitle>Highest AI cost users</CardTitle>
          <CardDescription>Monthly revenue each user brings in against the AI cost they create</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {data.topUsers.length === 0 ? (
            <p className="px-6 py-8 text-sm text-muted-foreground">No AI usage yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-y border-border text-left text-xs text-muted-foreground">
                  <th className="px-6 py-2 font-medium">User</th>
                  <th className="px-4 py-2 font-medium">Plan</th>
                  <th className="px-4 py-2 text-right font-medium">Monthly revenue</th>
                  <th className="px-4 py-2 text-right font-medium">AI cost (30d)</th>
                  <th className="px-4 py-2 text-right font-medium">AI cost (all time)</th>
                  <th className="px-4 py-2 text-right font-medium">Monthly margin</th>
                  <th className="px-6 py-2 text-right font-medium">AI calls</th>
                </tr>
              </thead>
              <tbody>
                {data.topUsers.map((u) => {
                  const cost30 = u.aiCostLast30Usd * rate;
                  const margin = u.mrrInr - cost30;
                  return (
                    <tr key={u.userId} className="border-b border-border last:border-0">
                      <td className="px-6 py-3">
                        <Link href={`/users/${u.userId}`} className="font-medium hover:underline">
                          {u.displayName || u.email || u.userId}
                        </Link>
                        {u.email && u.displayName ? (
                          <p className="text-xs text-muted-foreground">{u.email}</p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={u.plan === "premium" ? "success" : "default"}>
                          {u.plan === "premium"
                            ? `Premium · ${u.billingDuration ? DURATION_LABELS[u.billingDuration] : ""}`
                            : "Free"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">{formatInr(u.mrrInr)}</td>
                      <td className="px-4 py-3 text-right">{formatInr(cost30)}</td>
                      <td className="px-4 py-3 text-right">{formatInr(u.aiCostUsd * rate)}</td>
                      <td className={cn("px-4 py-3 text-right", margin < 0 ? "text-destructive" : "text-success")}>
                        {formatInr(margin)}
                      </td>
                      <td className="px-6 py-3 text-right text-muted-foreground">{u.aiCalls}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
      )}

      <p className="text-xs text-muted-foreground">
        Gross figures use App Store list prices and exclude Apple's commission and taxes. AI cost is
        estimated from token usage. Updated {new Date(data.generatedAt).toLocaleString("en-IN")}.
      </p>
    </div>
  );
}

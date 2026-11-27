"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AdminStats } from "@/types/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const PLAN_COLORS = { free: "#a1a1aa", plus: "#0d9488", pro: "#7c3aed" };

export function SignupsChart({ data }: { data: AdminStats["signupsByDay"] }) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>New users</CardTitle>
        <CardDescription>Signups over the last 14 days</CardDescription>
      </CardHeader>
      <CardContent className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="signups" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0d9488" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#0d9488" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#e4e4e7" vertical={false} />
            <XAxis
              dataKey="date"
              tick={{ fill: "#71717a", fontSize: 11 }}
              tickFormatter={(v) => v.slice(5)}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: "#71717a", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={28}
            />
            <Tooltip
              contentStyle={{
                background: "#ffffff",
                border: "1px solid #e4e4e7",
                borderRadius: 8,
                boxShadow: "0 8px 24px rgba(24,24,27,0.08)",
              }}
              labelStyle={{ color: "#71717a" }}
            />
            <Area
              type="monotone"
              dataKey="count"
              name="Signups"
              stroke="#0d9488"
              fill="url(#signups)"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

export function PlanDonut({ breakdown }: { breakdown: AdminStats["planBreakdown"] }) {
  const data = [
    { name: "Free", value: breakdown.free, key: "free" as const },
    { name: "Plus", value: breakdown.plus, key: "plus" as const },
    { name: "Pro", value: breakdown.pro, key: "pro" as const },
  ];
  const total = data.reduce((s, d) => s + d.value, 0) || 1;

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Plan mix</CardTitle>
        <CardDescription>Who is on Free vs paid</CardDescription>
      </CardHeader>
      <CardContent className="flex items-center gap-4">
        <div className="h-44 w-44 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={data} dataKey="value" innerRadius={48} outerRadius={70} paddingAngle={3} stroke="none">
                {data.map((entry) => (
                  <Cell key={entry.key} fill={PLAN_COLORS[entry.key]} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>
        <ul className="space-y-2 text-sm">
          {data.map((d) => (
            <li key={d.key} className="flex items-center justify-between gap-6">
              <span className="flex items-center gap-2 text-muted-foreground">
                <span className="h-2 w-2 rounded-full" style={{ background: PLAN_COLORS[d.key] }} />
                {d.name}
              </span>
              <span className="font-medium">
                {d.value}{" "}
                <span className="text-xs text-muted-foreground">
                  ({Math.round((d.value / total) * 100)}%)
                </span>
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

import Link from "next/link";
import { apiClient } from "@/lib/api-client";
import { loadAdmin, requireAdminSession } from "@/lib/load-admin";
import { Header } from "@/components/layout/header";
import { PageMotion } from "@/components/motion/page-motion";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { PlanDonut, SignupsChart } from "@/components/dashboard/charts";
import { ErrorBanner } from "@/components/shared/error-banner";
import { PlanBadge, StatusBadge } from "@/components/shared/plan-badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatRelative, userName } from "@/lib/utils";
import { isAiAdminRole } from "@/lib/roles";

function formatUsd(value: number) {
  if (value > 0 && value < 0.01) return `$${value.toFixed(4)}`;
  return `$${value.toFixed(2)}`;
}

export default async function DashboardPage() {
  const session = await requireAdminSession();
  const loaded = await loadAdmin(async () => apiClient.getStats(session.accessToken));

  if (!loaded.ok) {
    return (
      <>
        <Header title="Dashboard" description="Live pulse of Haaya Nutrition users, plans, and AI." />
        <PageMotion>
          <div className="p-6">
            <ErrorBanner message={loaded.error} />
          </div>
        </PageMotion>
      </>
    );
  }

  const stats = loaded.data;
  const aiAdmin = isAiAdminRole(session.user.role);
  const paid = stats.paidUsers ?? stats.planBreakdown.plus + stats.planBreakdown.pro;
  const free = stats.freeUsers ?? stats.planBreakdown.free;

  return (
    <>
      <Header title="Dashboard" description="Live pulse of Haaya Nutrition users, plans, and AI." />
      <PageMotion>
        <div className="space-y-6 p-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <KpiCard
              label="Users"
              value={stats.totalUsers}
              hint={`${stats.newUsersThisWeek} new this week`}
              series={stats.signupsByDay}
              delay={0.02}
            />
            <KpiCard
              label="On Free"
              value={aiAdmin ? free : stats.planBreakdown.free}
              hint={aiAdmin ? `${paid} paid` : `${paid} on Plus or Pro`}
              delay={0.08}
              accent="violet"
            />
            <KpiCard
              label="Active today"
              value={stats.activeToday}
              hint={`${stats.loginsToday} logins today`}
              delay={0.14}
              accent="sky"
            />
            <KpiCard
              label="AI calls today"
              value={stats.aiJobsToday}
              hint={`${stats.aiJobsThisWeek} this week · ${stats.aiFailedToday ?? 0} failed`}
              series={stats.aiJobsByDay}
              delay={0.2}
            />
            <KpiCard
              label="Avg monthly AI / user"
              value={formatUsd(stats.avgMonthlyAiCostPerUserUsd ?? 0)}
              hint={`Total ${formatUsd(stats.aiEstimatedCostUsd ?? 0)} all time`}
              delay={0.26}
              accent="teal"
            />
          </div>

          {stats.suspendedUsers > 0 && (
            <Card>
              <CardContent className="flex items-center justify-between gap-4 p-4 text-sm">
                <p>
                  <span className="font-medium">{stats.suspendedUsers}</span>{" "}
                  <span className="text-muted-foreground">
                    suspended user{stats.suspendedUsers === 1 ? "" : "s"}
                  </span>
                </p>
                {aiAdmin ? null : (
                  <Link href="/users?status=suspended" className="text-xs text-success hover:underline">
                    Review
                  </Link>
                )}
              </CardContent>
            </Card>
          )}

          <div className="grid gap-4 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <SignupsChart data={stats.signupsByDay} />
            </div>
            <div className="lg:col-span-2">
              <PlanDonut breakdown={stats.planBreakdown} />
            </div>
          </div>

          {aiAdmin ? (
            <Card>
              <CardHeader>
                <CardTitle>Recent signups</CardTitle>
                <CardDescription>
                  {stats.newUsersThisWeek} new account{stats.newUsersThisWeek === 1 ? "" : "s"} this week.
                  Individual signup records are hidden for AI Admin.
                </CardDescription>
              </CardHeader>
            </Card>
          ) : (
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle>Recent signups</CardTitle>
                <CardDescription>Newest people who joined Haaya Nutrition</CardDescription>
              </div>
              <Link href="/users" className="text-xs text-foreground/80 hover:text-success hover:underline">
                View all
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-y border-border text-left text-xs text-muted-foreground">
                    <th className="px-6 py-2 font-medium">User</th>
                    <th className="px-4 py-2 font-medium">Plan</th>
                    <th className="px-4 py-2 font-medium">Status</th>
                    <th className="px-6 py-2 font-medium">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentSignups.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-8 text-center text-muted-foreground">
                        No users yet.
                      </td>
                    </tr>
                  ) : (
                    stats.recentSignups.map((user) => (
                      <tr key={user.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                        <td className="px-6 py-3">
                          <Link href={`/users/${user.id}`} className="font-medium hover:underline">
                            {userName(user)}
                          </Link>
                          <p className="text-xs text-muted-foreground">{user.email}</p>
                        </td>
                        <td className="px-4 py-3">
                          <PlanBadge plan={user.plan} />
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={user.status} />
                        </td>
                        <td className="px-6 py-3 text-muted-foreground">{formatRelative(user.createdAt)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>
          )}
        </div>
      </PageMotion>
    </>
  );
}

"use client";

import type { AiUsageFeature, UpdateUserInput, UserDetail, UserPlan } from "@/types/api";
import { AI_FEATURE_LABELS, AI_USAGE_FEATURES } from "@/types/api";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PlanBadge, StatusBadge } from "@/components/shared/plan-badge";
import { ActivityFeed } from "@/components/shared/activity-feed";
import { WelcomeEmailDialog } from "@/components/users/welcome-email-dialog";
import { apiClient } from "@/lib/api-client";
import { formatDate, formatRelative, initials, planLabel, userName } from "@/lib/utils";

function formatUsd(value: number) {
  if (value > 0 && value < 0.01) return `$${value.toFixed(4)}`;
  return `$${value.toFixed(2)}`;
}

function ageYearsFromDob(dob?: string) {
  if (!dob) return undefined;
  const parsed = new Date(dob.includes("T") ? dob : `${dob}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return undefined;
  const now = new Date();
  let age = now.getFullYear() - parsed.getFullYear();
  const m = now.getMonth() - parsed.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < parsed.getDate())) age -= 1;
  return age >= 0 && age <= 130 ? age : undefined;
}

export function UserDetailView({ data, accessToken }: { data: UserDetail; accessToken: string }) {
  const router = useRouter();
  const { user, goal, aiUsage, loginActivity, activity } = data;
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState({
    displayName: user.displayName ?? "",
    email: user.email ?? "",
    age: user.profile?.age?.toString() ?? "",
    dateOfBirth: user.profile?.dateOfBirth ?? "",
    gender: user.profile?.gender ?? "",
    heightCm: user.profile?.heightCm?.toString() ?? "",
    weightKg: user.profile?.weightKg?.toString() ?? "",
    country: user.profile?.country ?? "",
    timezone: user.profile?.timezone ?? "",
  });

  const run = async (fn: () => Promise<unknown>, success: string, redirect?: string) => {
    setLoading(true);
    try {
      await fn();
      toast.success(success);
      if (redirect) router.push(redirect);
      else router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    } finally {
      setLoading(false);
    }
  };

  const patch = (body: UpdateUserInput) => run(() => apiClient.updateUser(accessToken, user.id, body), "User updated");

  const saveProfile = () => {
    const age =
      ageYearsFromDob(profile.dateOfBirth) ?? (profile.age ? Number(profile.age) : undefined);
    const heightCm = profile.heightCm ? Number(profile.heightCm) : undefined;
    const weightKg = profile.weightKg ? Number(profile.weightKg) : undefined;
    return patch({
      displayName: profile.displayName.trim() || undefined,
      email: profile.email.trim() || undefined,
      profile: {
        ...(age ? { age } : {}),
        ...(profile.dateOfBirth.trim() ? { dateOfBirth: profile.dateOfBirth.trim() } : {}),
        ...(profile.gender.trim() ? { gender: profile.gender.trim() } : {}),
        ...(heightCm ? { heightCm } : {}),
        ...(weightKg ? { weightKg } : {}),
        ...(profile.country.trim() ? { country: profile.country.trim() } : {}),
        ...(profile.timezone.trim() ? { timezone: profile.timezone.trim() } : {}),
      },
    });
  };

  const featureRows = AI_USAGE_FEATURES.map((feature: AiUsageFeature) => ({
    feature,
    label: AI_FEATURE_LABELS[feature],
    value: aiUsage.byFeature?.[feature] ?? 0,
  })).filter((row) => row.value > 0);

  return (
    <div className="space-y-6">
      {user.status === "deleted" ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm">
          <p className="font-medium text-destructive">This account is deleted</p>
          <p className="mt-1 text-muted-foreground">
            It sits in Trash and cannot sign in.
            {user.deletedAt ? ` Deleted ${formatRelative(user.deletedAt)}.` : ""}
          </p>
        </div>
      ) : null}

      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6 shadow-sm md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <Avatar className="h-14 w-14">
            <AvatarFallback className="text-base">{initials(userName(user))}</AvatarFallback>
          </Avatar>
          <div>
            <h2 className="text-xl font-semibold">{userName(user)}</h2>
            <p className="text-sm text-muted-foreground">{user.email}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <PlanBadge plan={user.plan} />
              <StatusBadge status={user.status} />
              <Badge>{user.role}</Badge>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {user.status !== "deleted"
            ? (["free", "premium"] as UserPlan[]).map((plan) => (
                <Button
                  key={plan}
                  size="sm"
                  variant={user.plan === plan ? "teal" : "outline"}
                  disabled={loading || user.plan === plan}
                  onClick={() => patch({ plan })}
                >
                  {planLabel(plan)}
                </Button>
              ))
            : null}
          {user.status === "active" ? (
            <Button
              size="sm"
              variant="outline"
              disabled={loading}
              onClick={() => {
                const confirmed = window.confirm(
                  "Suspend this account until further notice?\n\nThe member will be signed out and see: “Your account is temporarily kept on hold. Please come back after a while or email support.”",
                );
                if (confirmed) void patch({ status: "suspended" });
              }}
            >
              Suspend
            </Button>
          ) : user.status === "suspended" ? (
            <Button size="sm" variant="outline" disabled={loading} onClick={() => patch({ status: "active" })}>
              Unsuspend
            </Button>
          ) : user.status === "deleted" ? (
            <Button
              size="sm"
              variant="outline"
              disabled={loading}
              onClick={() =>
                run(
                  () => apiClient.updateUser(accessToken, user.id, { status: "active" }),
                  "Account restored from trash",
                )
              }
            >
              Restore from trash
            </Button>
          ) : null}
          {user.status === "active" && user.role === "user" && user.email ? (
            <WelcomeEmailDialog
              accessToken={accessToken}
              userId={user.id}
              email={user.email}
              displayName={user.displayName}
            />
          ) : null}
          {user.status !== "deleted" && (
            <Button
              size="sm"
              variant="destructive"
              disabled={loading}
              onClick={() => {
                const confirmed = window.confirm(
                  "Move this account to Trash?\n\nThe member will be signed out immediately. You can still find them under Users → Trash.",
                );
                if (confirmed) {
                  void run(
                    () => apiClient.deleteUser(accessToken, user.id),
                    "Account moved to trash",
                    "/users?status=deleted",
                  );
                }
              }}
            >
              Move to trash
            </Button>
          )}
        </div>
      </div>

      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="plan">Plan</TabsTrigger>
          <TabsTrigger value="login">Login</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
          <TabsTrigger value="ai">AI</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Basic information</CardTitle>
                <CardDescription>Identity and body stats on file</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="displayName">Name</Label>
                    <Input
                      id="displayName"
                      value={profile.displayName}
                      onChange={(e) => setProfile((p) => ({ ...p, displayName: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={profile.email}
                      onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="dateOfBirth">Date of birth</Label>
                    <Input
                      id="dateOfBirth"
                      type="date"
                      value={profile.dateOfBirth.slice(0, 10)}
                      onChange={(e) => {
                        const dob = e.target.value;
                        const age = ageYearsFromDob(dob);
                        setProfile((p) => ({
                          ...p,
                          dateOfBirth: dob,
                          age: age != null ? String(age) : p.age,
                        }));
                      }}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="age">Age</Label>
                    <Input
                      id="age"
                      type="number"
                      min={13}
                      max={100}
                      value={profile.age}
                      readOnly
                      className="bg-muted/40"
                      title="Derived from date of birth"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="gender">Gender</Label>
                    <Input
                      id="gender"
                      value={profile.gender}
                      onChange={(e) => setProfile((p) => ({ ...p, gender: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="heightCm">Height (cm)</Label>
                    <Input
                      id="heightCm"
                      type="number"
                      min={100}
                      max={250}
                      value={profile.heightCm}
                      onChange={(e) => setProfile((p) => ({ ...p, heightCm: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="weightKg">Weight (kg)</Label>
                    <Input
                      id="weightKg"
                      type="number"
                      min={30}
                      max={300}
                      value={profile.weightKg}
                      onChange={(e) => setProfile((p) => ({ ...p, weightKg: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="country">Country</Label>
                    <Input
                      id="country"
                      value={profile.country}
                      onChange={(e) => setProfile((p) => ({ ...p, country: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="timezone">Timezone</Label>
                    <Input
                      id="timezone"
                      value={profile.timezone}
                      onChange={(e) => setProfile((p) => ({ ...p, timezone: e.target.value }))}
                    />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  Joined {formatDate(user.createdAt)} · Last active {formatDate(user.lastActiveAt)}
                  {user.deletedAt ? ` · Deleted ${formatDate(user.deletedAt)}` : ""}
                </p>
                <Button size="sm" variant="teal" disabled={loading} onClick={saveProfile}>
                  Save profile
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Active goal</CardTitle>
                <CardDescription>Current recomposition target</CardDescription>
              </CardHeader>
              <CardContent>
                {goal ? (
                  <div className="space-y-3 text-sm">
                    <p className="font-medium">{goal.title}</p>
                    <Progress value={goal.progressPercent} />
                    <p className="text-muted-foreground">{goal.progressPercent}% · {goal.status.replace("_", " ")}</p>
                    <p>
                      Body fat {goal.currentBodyFat}% → {goal.targetBodyFat}%
                    </p>
                    <p>
                      Weight {goal.currentWeight} → {goal.targetWeight} lb
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No active goal</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="plan">
          <Card>
            <CardHeader>
              <CardTitle>Current plan</CardTitle>
              <CardDescription>Admin-managed. No billing processor.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <PlanBadge plan={user.plan} />
                <span className="text-sm text-muted-foreground">Assigned {formatRelative(user.updatedAt)}</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Use the plan buttons in the header to move this member between Free and Premium.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="login">
          <Card>
            <CardHeader>
              <CardTitle>Login activity</CardTitle>
              <CardDescription>Recent sign-ins for this account</CardDescription>
            </CardHeader>
            <CardContent>
              <ActivityFeed events={loginActivity} empty="No logins recorded." />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activity">
          <Card>
            <CardHeader>
              <CardTitle>Overall activity</CardTitle>
              <CardDescription>Nutrition, AI, goals, and account changes</CardDescription>
            </CardHeader>
            <CardContent>
              <ActivityFeed events={activity} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ai">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: "All time", value: aiUsage.total },
              { label: "Today", value: aiUsage.today },
              { label: "This week", value: aiUsage.thisWeek },
              {
                label: "Tokens",
                value: (aiUsage.tokens?.totalTokens ?? 0).toLocaleString(),
              },
              {
                label: "Avg monthly cost",
                value: `${formatUsd(aiUsage.avgMonthlyCostUsd ?? 0)}/mo`,
                hint: `Total ${formatUsd(aiUsage.estimatedCostUsd ?? 0)}`,
              },
            ].map((stat) => (
              <Card key={stat.label}>
                <CardContent className="p-5">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">{stat.label}</p>
                  <p className="mt-2 text-2xl font-semibold tracking-tight">{stat.value}</p>
                  {"hint" in stat && stat.hint && (
                    <p className="mt-1 text-xs text-muted-foreground">{stat.hint}</p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          {featureRows.length > 0 && (
            <Card className="mt-4">
              <CardHeader>
                <CardTitle>By feature</CardTitle>
                <CardDescription>
                  {aiUsage.failed} failed call{aiUsage.failed === 1 ? "" : "s"}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {featureRows.map((row) => {
                  const pct = aiUsage.total ? Math.round((row.value / aiUsage.total) * 100) : 0;
                  return (
                    <div key={row.feature}>
                      <div className="mb-1 flex justify-between text-sm">
                        <span>{row.label}</span>
                        <span className="text-muted-foreground">
                          {row.value} ({pct}%)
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
                })}
              </CardContent>
            </Card>
          )}

          <Card className="mt-4">
            <CardHeader>
              <CardTitle>Recent AI calls</CardTitle>
              <CardDescription>Metered requests for this user</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {(aiUsage.recentCalls ?? []).length === 0 ? (
                <p className="px-6 py-8 text-sm text-muted-foreground">No AI requests yet.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-y border-border text-left text-xs text-muted-foreground">
                      <th className="px-6 py-2 font-medium">Feature</th>
                      <th className="px-4 py-2 font-medium">Status</th>
                      <th className="px-4 py-2 font-medium">Latency</th>
                      <th className="px-4 py-2 font-medium">Tokens</th>
                      <th className="px-6 py-2 font-medium">When</th>
                    </tr>
                  </thead>
                  <tbody>
                    {aiUsage.recentCalls.map((call) => (
                      <tr key={call.id} className="border-b border-border last:border-0">
                        <td className="px-6 py-3 font-medium">{AI_FEATURE_LABELS[call.feature]}</td>
                        <td className="px-4 py-3">
                          <Badge variant={call.status === "failed" ? "destructive" : "success"}>
                            {call.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{call.latencyMs} ms</td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {call.totalTokens != null ? call.totalTokens.toLocaleString() : "—"}
                        </td>
                        <td className="px-6 py-3 text-muted-foreground">{formatRelative(call.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

"use client";

import type { UserPlan, UserStatus } from "@/types/api";
import { Badge } from "@/components/ui/badge";
import { planLabel } from "@/lib/utils";

export function PlanBadge({ plan }: { plan: UserPlan }) {
  const variant =
    plan === "premium"
      ? "tier-pro"
      : plan === "pro" || plan === "plus"
        ? "success"
        : "default";
  return <Badge variant={variant}>{planLabel(plan)}</Badge>;
}

export function StatusBadge({ status }: { status: UserStatus }) {
  const variant =
    status === "active" ? "success" : status === "suspended" ? "warning" : "destructive";
  const label =
    status === "active" ? "Active" : status === "suspended" ? "Suspended" : "Deleted";
  return <Badge variant={variant}>{label}</Badge>;
}

import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { ActivityType, User, UserPlan } from "@/types/api";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | undefined) {
  if (!date) return "—";
  return new Date(date).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatDateShort(date: string | undefined) {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function formatRelative(date: string | undefined) {
  if (!date) return "Never";
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 14) return `${days}d ago`;
  return formatDateShort(date);
}

export function userName(user: Pick<User, "displayName" | "email" | "id">) {
  return user.displayName || user.email || user.id.slice(0, 8);
}

export function initials(name?: string) {
  if (!name) return "P";
  return name
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

export function planLabel(plan: UserPlan) {
  if (plan === "premium") return "Premium";
  if (plan === "pro" || plan === "plus") return "Pro";
  return "Free";
}

export const ACTIVITY_LABELS: Record<ActivityType, string> = {
  signup: "Signed up",
  login: "Signed in",
  logout: "Signed out",
  nutrition_log: "Logged nutrition",
  ai_request: "AI request",
  goal_update: "Updated goal",
  status_change: "Account change",
};

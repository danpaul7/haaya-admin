"use client";

import Link from "next/link";
import type { ActivityEvent } from "@/types/api";
import { ACTIVITY_LABELS, formatRelative, userName, cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

const typeVariant: Record<string, "default" | "success" | "warning" | "destructive"> = {
  signup: "success",
  login: "default",
  logout: "default",
  nutrition_log: "default",
  ai_request: "warning",
  goal_update: "default",
  status_change: "destructive",
};

export function ActivityFeed({ events, empty = "No activity yet." }: { events: ActivityEvent[]; empty?: string }) {
  if (events.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">{empty}</p>;
  }

  return (
    <ol className="space-y-0 divide-y divide-border">
      {events.map((event) => (
        <li key={event.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
          <div
            className={cn(
              "mt-1 h-2 w-2 shrink-0 rounded-full",
              event.type === "signup" ? "bg-success/70" : "bg-border",
            )}
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={typeVariant[event.type] ?? "default"}>{ACTIVITY_LABELS[event.type]}</Badge>
              <Link href={`/users/${event.userId}`} className="truncate text-sm font-medium hover:underline">
                {userName({
                  id: event.userId,
                  displayName: event.userDisplayName,
                  email: event.userEmail,
                })}
              </Link>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">{formatRelative(event.createdAt)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

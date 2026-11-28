"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { Wrench } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import type { ActivePresence } from "@/types/api";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";

function formatRelative(iso: string) {
  const ms = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(ms) || ms < 0) return "just now";
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return "just now";
  if (minutes === 1) return "1 min ago";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  return hours === 1 ? "1 hr ago" : `${hours} hr ago`;
}

export function MaintenanceToggle() {
  const { data: session } = useSession();
  const token = session?.accessToken;
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [presence, setPresence] = useState<ActivePresence | null>(null);
  const [presenceLoading, setPresenceLoading] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const settings = await apiClient.getSettings(token);
      setEnabled(settings.maintenanceEnabled);
      setReady(true);
    } catch {
      setReady(true);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const loadPresence = useCallback(async () => {
    if (!token) return;
    setPresenceLoading(true);
    try {
      const data = await apiClient.getActivePresence(token);
      setPresence(data);
    } catch {
      setPresence(null);
      toast.error("Could not load active users");
    } finally {
      setPresenceLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!confirmOpen) return;
    void loadPresence();
  }, [confirmOpen, loadPresence]);

  const apply = async (next: boolean) => {
    if (!token) return;
    setLoading(true);
    try {
      const settings = await apiClient.updateSettings(token, { maintenanceEnabled: next });
      setEnabled(settings.maintenanceEnabled);
      toast.success(
        settings.maintenanceEnabled
          ? "Maintenance mode is on. Logged-in mobile users will be blocked until you end it."
          : "Maintenance mode is off. The app is open again.",
      );
      setConfirmOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update maintenance mode");
    } finally {
      setLoading(false);
    }
  };

  if (!ready) {
    return (
      <Button variant="outline" size="sm" disabled className="gap-1.5">
        <Wrench className="h-3.5 w-3.5" />
        Maintenance
      </Button>
    );
  }

  return (
    <>
      <Button
        variant={enabled ? "default" : "outline"}
        size="sm"
        className={
          enabled
            ? "gap-1.5 bg-amber-600 text-white hover:bg-amber-700"
            : "gap-1.5"
        }
        disabled={loading}
        onClick={() => {
          if (enabled) {
            void apply(false);
          } else {
            setConfirmOpen(true);
          }
        }}
      >
        <Wrench className="h-3.5 w-3.5" />
        {enabled ? "End maintenance" : "Start maintenance"}
      </Button>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Start maintenance?</DialogTitle>
            <DialogDescription>
              Mobile users already in the app will be blocked on their next request and asked to wait.
              New sign-in is also closed. Admin stays open.
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-lg border bg-muted/40 p-3">
            {presenceLoading ? (
              <p className="text-sm text-muted-foreground">Checking who has the app open…</p>
            ) : presence ? (
              <div className="space-y-2">
                <p className="text-sm font-medium">
                  {presence.activeNow === 0
                    ? "No users currently have the app open"
                    : `${presence.activeNow} user${presence.activeNow === 1 ? "" : "s"} currently have the app open`}
                </p>
                <p className="text-xs text-muted-foreground">
                  Based on authenticated activity in the last {presence.windowMinutes} minutes.
                </p>
                {presence.users.length > 0 ? (
                  <ScrollArea className="h-40 rounded-md border bg-background">
                    <ul className="divide-y p-1">
                      {presence.users.map((user) => (
                        <li key={user.id} className="flex items-start justify-between gap-3 px-2 py-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">
                              {user.displayName || "Unnamed user"}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {user.email || user.id}
                            </p>
                          </div>
                          <span className="shrink-0 text-xs text-muted-foreground">
                            {formatRelative(user.lastActiveAt)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </ScrollArea>
                ) : null}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Active user list unavailable.</p>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)} disabled={loading}>
              Cancel
            </Button>
            <Button
              className="bg-amber-600 text-white hover:bg-amber-700"
              disabled={loading}
              onClick={() => void apply(true)}
            >
              {loading ? "Starting…" : "Start maintenance"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

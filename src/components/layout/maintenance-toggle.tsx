"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { Wrench } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function MaintenanceToggle() {
  const { data: session } = useSession();
  const token = session?.accessToken;
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [ready, setReady] = useState(false);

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

  const apply = async (next: boolean) => {
    if (!token) return;
    setLoading(true);
    try {
      const settings = await apiClient.updateSettings(token, { maintenanceEnabled: next });
      setEnabled(settings.maintenanceEnabled);
      toast.success(
        settings.maintenanceEnabled
          ? "Maintenance mode is on. Mobile users cannot sign in."
          : "Maintenance mode is off. Sign-in is open again.",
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
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Start maintenance?</DialogTitle>
            <DialogDescription>
              Mobile users will not be able to sign in until you end maintenance. They will see a
              short notice that the service is temporarily unavailable. Admin sign-in stays open.
            </DialogDescription>
          </DialogHeader>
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

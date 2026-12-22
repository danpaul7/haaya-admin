"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Pencil } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import type { AdminSubscriptionPlan } from "@/types/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function EditPlanDialog({
  accessToken,
  plan,
}: {
  accessToken: string;
  plan: AdminSubscriptionPlan;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const scanLimit = plan.usageLimits.find((l) => l.featureKey === "food_scan");
  const resetPeriod: "daily" | "monthly" =
    scanLimit?.resetPeriod === "monthly" || (!scanLimit && plan.planKey !== "free") ? "monthly" : "daily";
  const [form, setForm] = useState({
    displayName: plan.displayName,
    description: plan.description,
    positioning: plan.positioning,
    badgeLabel: plan.badgeLabel ?? "",
    displayOrder: String(plan.displayOrder),
    isActive: plan.isActive,
    isPublished: plan.isPublished,
    scanLimit: String(scanLimit?.limitValue ?? ""),
  });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const publishChanged = form.isPublished !== plan.isPublished;
      await apiClient.updateSubscriptionPlan(accessToken, plan.planKey, {
        displayName: form.displayName.trim(),
        description: form.description.trim(),
        positioning: form.positioning.trim(),
        badgeLabel: form.badgeLabel.trim() || null,
        displayOrder: Number(form.displayOrder) || 0,
        isActive: form.isActive,
        isPublished: form.isPublished,
        ...(publishChanged ? { confirm: true as const } : {}),
      });
      const limitValue = Number(form.scanLimit);
      if (Number.isFinite(limitValue) && limitValue > 0) {
        await apiClient.updateSubscriptionUsageLimit(accessToken, plan.planKey, {
          featureKey: "food_scan",
          limitValue,
          resetPeriod,
        });
      }
      toast.success("Plan updated");
      setOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update plan");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Pencil className="mr-1.5 h-3.5 w-3.5" />
          Edit
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit {plan.displayName}</DialogTitle>
          <DialogDescription>
            Update catalog metadata and the food scan allowance. Leave scans empty for unlimited.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="displayName">Display name</Label>
            <Input
              id="displayName"
              value={form.displayName}
              onChange={(e) => setForm((f) => ({ ...f, displayName: e.target.value }))}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <textarea
              id="description"
              className="min-h-[88px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="positioning">Positioning</Label>
              <Input
                id="positioning"
                value={form.positioning}
                onChange={(e) => setForm((f) => ({ ...f, positioning: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="badgeLabel">Badge</Label>
              <Input
                id="badgeLabel"
                value={form.badgeLabel}
                onChange={(e) => setForm((f) => ({ ...f, badgeLabel: e.target.value }))}
                placeholder="Most Complete"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="displayOrder">Display order</Label>
              <Input
                id="displayOrder"
                type="number"
                min={0}
                value={form.displayOrder}
                onChange={(e) => setForm((f) => ({ ...f, displayOrder: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="scanLimit">
                {resetPeriod === "daily" ? "Food scans per day" : "Food scans per month"}
              </Label>
              <Input
                id="scanLimit"
                type="number"
                min={1}
                placeholder="Unlimited"
                value={form.scanLimit}
                onChange={(e) => setForm((f) => ({ ...f, scanLimit: e.target.value }))}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
              />
              Active
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) => setForm((f) => ({ ...f, isPublished: e.target.checked }))}
              />
              Published
            </label>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

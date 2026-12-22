"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";
import type { AdminSubscriptionPlan, BillingDuration, SellablePlanKey } from "@/types/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const DURATIONS: Array<{ key: BillingDuration; label: string }> = [
  { key: "monthly", label: "Monthly" },
  { key: "quarterly", label: "3 Months" },
  { key: "six_month", label: "6 Months" },
  { key: "yearly", label: "Yearly" },
];

function priceKey(planKey: SellablePlanKey, duration: BillingDuration) {
  return `${planKey}:${duration}`;
}

export function PricingGrid({
  accessToken,
  plans: allPlans,
}: {
  accessToken: string;
  plans: AdminSubscriptionPlan[];
}) {
  const plans = useMemo(() => allPlans.filter((plan) => plan.planKey !== "free"), [allPlans]);
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const initial = useMemo(() => {
    const map: Record<string, string> = {};
    for (const plan of plans) {
      for (const duration of DURATIONS) {
        const found = plan.prices.find((p) => p.billingDuration === duration.key);
        map[priceKey(plan.planKey, duration.key)] = String(found?.amount ?? 0);
      }
    }
    return map;
  }, [plans]);

  const [amounts, setAmounts] = useState(initial);

  const validate = () => {
    for (const plan of plans) {
      for (const duration of DURATIONS) {
        const raw = amounts[priceKey(plan.planKey, duration.key)];
        const value = Number(raw);
        if (!Number.isFinite(value) || value < 0) {
          toast.error(`Invalid amount for ${plan.displayName} / ${duration.label}`);
          return false;
        }
      }
    }
    return true;
  };

  const publish = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      await Promise.all(
        plans.map((plan) =>
          apiClient.updateSubscriptionPlanPrices(accessToken, plan.planKey, {
            confirm: true,
            prices: DURATIONS.map((duration) => ({
              billingDuration: duration.key,
              amount: Number(amounts[priceKey(plan.planKey, duration.key)]),
              currency: "INR",
              isActive: true,
            })),
          }),
        ),
      );
      toast.success("Pricing published");
      setConfirmOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not publish pricing");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Reference amounts only. The iOS app charges and shows Apple&apos;s localized App Store price
        for each product; change real prices in App Store Connect.
      </p>
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-muted/40 text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Duration</th>
              {plans.map((plan) => (
                <th key={plan.planKey} className="px-4 py-3 font-medium">
                  {plan.displayName} (INR)
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DURATIONS.map((duration) => (
              <tr key={duration.key} className="border-t border-border">
                <td className="px-4 py-3">
                  <div className="font-medium">{duration.label}</div>
                  <div className="font-mono text-xs text-muted-foreground">
                    {plans[0]?.prices.find((p) => p.billingDuration === duration.key)?.appStoreProductId ?? ""}
                  </div>
                </td>
                {plans.map((plan) => {
                  const key = priceKey(plan.planKey, duration.key);
                  return (
                    <td key={key} className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">₹</span>
                        <Input
                          type="number"
                          min={0}
                          step="1"
                          value={amounts[key]}
                          onChange={(e) =>
                            setAmounts((prev) => ({ ...prev, [key]: e.target.value }))
                          }
                          className="max-w-[140px]"
                        />
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Button onClick={() => (validate() ? setConfirmOpen(true) : undefined)}>
        Publish pricing
      </Button>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Publish INR pricing?</DialogTitle>
            <DialogDescription>
              This updates live amounts for Haaya Premium across all billing durations. Confirm
              before continuing.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button onClick={publish} disabled={loading}>
              {loading ? "Publishing…" : "Confirm publish"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";
import type {
  AdminSubscriptionPlan,
  SellablePlanKey,
  SubscriptionFeatureCatalogItem,
} from "@/types/api";
import { Button } from "@/components/ui/button";

export function FeaturesMatrix({
  accessToken,
  plans,
  features,
}: {
  accessToken: string;
  plans: AdminSubscriptionPlan[];
  features: SubscriptionFeatureCatalogItem[];
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const initial = useMemo(() => {
    const map: Record<string, boolean> = {};
    for (const plan of plans) {
      for (const feature of plan.features) {
        map[`${plan.planKey}:${feature.featureKey}`] = feature.isEnabled;
      }
    }
    return map;
  }, [plans]);
  const [enabled, setEnabled] = useState(initial);

  const toggle = (planKey: SellablePlanKey, featureKey: string) => {
    const key = `${planKey}:${featureKey}`;
    setEnabled((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const save = async () => {
    setLoading(true);
    try {
      await Promise.all(
        plans.map((plan) =>
          apiClient.updateSubscriptionPlanFeatures(accessToken, plan.planKey, {
            features: features.map((f) => ({
              featureKey: f.featureKey,
              isEnabled: enabled[`${plan.planKey}:${f.featureKey}`] ?? false,
            })),
          }),
        ),
      );
      toast.success("Feature map saved");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save features");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="bg-muted/40 text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Feature</th>
              {plans.map((plan) => (
                <th key={plan.planKey} className="px-4 py-3 font-medium">
                  {plan.displayName}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {features.map((feature) => (
              <tr key={feature.featureKey} className="border-t border-border">
                <td className="px-4 py-3">
                  <div className="font-medium text-foreground">{feature.displayName}</div>
                  <div className="text-xs text-muted-foreground">{feature.featureKey}</div>
                </td>
                {plans.map((plan) => {
                  const key = `${plan.planKey}:${feature.featureKey}`;
                  return (
                    <td key={key} className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={enabled[key] ?? false}
                        onChange={() => toggle(plan.planKey, feature.featureKey)}
                        aria-label={`${feature.displayName} on ${plan.displayName}`}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Button onClick={save} disabled={loading}>
        {loading ? "Saving…" : "Save feature map"}
      </Button>
    </div>
  );
}

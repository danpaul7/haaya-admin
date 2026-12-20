import { apiClient } from "@/lib/api-client";
import { loadAdmin, requireAdminSession } from "@/lib/load-admin";
import { Header } from "@/components/layout/header";
import { PageMotion } from "@/components/motion/page-motion";
import { ErrorBanner } from "@/components/shared/error-banner";
import { EditPlanDialog } from "@/components/subscriptions/edit-plan-dialog";
import { Badge } from "@/components/ui/badge";

export default async function SubscriptionPlansPage() {
  const session = await requireAdminSession();
  const loaded = await loadAdmin(() => apiClient.listSubscriptionCatalog(session.accessToken));

  if (!loaded.ok) {
    return (
      <>
        <Header title="Plans" description="Manage Haaya Premium catalog metadata." />
        <PageMotion>
          <div className="p-6">
            <ErrorBanner message={loaded.error} />
          </div>
        </PageMotion>
      </>
    );
  }

  const { plans } = loaded.data;

  return (
    <>
      <Header
        title="Plans"
        description="Subscription Management — Haaya Premium plan metadata and scan allowances."
      />
      <PageMotion>
        <div className="p-6">
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-muted/40 text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Plan</th>
                  <th className="px-4 py-3 font-medium">Positioning</th>
                  <th className="px-4 py-3 font-medium">Subscribers</th>
                  <th className="px-4 py-3 font-medium">Scan / month</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium" />
                </tr>
              </thead>
              <tbody>
                {plans.map((plan) => {
                  const scan =
                    plan.usageLimits.find((l) => l.featureKey === "food_scan")?.limitValue ?? "—";
                  return (
                    <tr key={plan.planKey} className="border-t border-border align-top">
                      <td className="px-4 py-4">
                        <div className="font-medium text-foreground">{plan.displayName}</div>
                        <div className="mt-1 max-w-sm text-xs text-muted-foreground">
                          {plan.description}
                        </div>
                        {plan.badgeLabel ? (
                          <Badge className="mt-2" variant="tier-pro">
                            {plan.badgeLabel}
                          </Badge>
                        ) : null}
                      </td>
                      <td className="px-4 py-4 text-muted-foreground">{plan.positioning}</td>
                      <td className="px-4 py-4">{plan.subscriberCount}</td>
                      <td className="px-4 py-4">{scan}</td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-1.5">
                          <Badge variant={plan.isActive ? "success" : "default"}>
                            {plan.isActive ? "Active" : "Inactive"}
                          </Badge>
                          <Badge variant={plan.isPublished ? "success" : "warning"}>
                            {plan.isPublished ? "Published" : "Draft"}
                          </Badge>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <EditPlanDialog accessToken={session.accessToken} plan={plan} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </PageMotion>
    </>
  );
}

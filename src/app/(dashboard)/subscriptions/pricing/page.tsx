import { apiClient } from "@/lib/api-client";
import { loadAdmin, requireAdminSession } from "@/lib/load-admin";
import { Header } from "@/components/layout/header";
import { PageMotion } from "@/components/motion/page-motion";
import { ErrorBanner } from "@/components/shared/error-banner";
import { PricingGrid } from "@/components/subscriptions/pricing-grid";

export default async function SubscriptionPricingPage() {
  const session = await requireAdminSession();
  const loaded = await loadAdmin(() => apiClient.listSubscriptionCatalog(session.accessToken));

  if (!loaded.ok) {
    return (
      <>
        <Header title="Pricing Configuration" description="INR prices by plan and billing duration." />
        <PageMotion>
          <div className="p-6">
            <ErrorBanner message={loaded.error} />
          </div>
        </PageMotion>
      </>
    );
  }

  return (
    <>
      <Header
        title="Pricing Configuration"
        description="Edit INR amounts for monthly, quarterly, 6-month, and yearly billing."
      />
      <PageMotion>
        <div className="p-6">
          <PricingGrid accessToken={session.accessToken} plans={loaded.data.plans} />
        </div>
      </PageMotion>
    </>
  );
}

import { apiClient } from "@/lib/api-client";
import { loadAdmin, requireAdminSession } from "@/lib/load-admin";
import { Header } from "@/components/layout/header";
import { PageMotion } from "@/components/motion/page-motion";
import { ErrorBanner } from "@/components/shared/error-banner";
import { FeaturesMatrix } from "@/components/subscriptions/features-matrix";

export default async function SubscriptionFeaturesPage() {
  const session = await requireAdminSession();
  const loaded = await loadAdmin(() => apiClient.listSubscriptionCatalog(session.accessToken));

  if (!loaded.ok) {
    return (
      <>
        <Header title="Feature Management" description="Toggle features per subscription plan." />
        <PageMotion>
          <div className="p-6">
            <ErrorBanner message={loaded.error} />
          </div>
        </PageMotion>
      </>
    );
  }

  const { plans, features } = loaded.data;

  return (
    <>
      <Header
        title="Feature Management"
        description="Manage catalog features for Haaya Premium. No features are locked by plan right now."
      />
      <PageMotion>
        <div className="p-6">
          <FeaturesMatrix
            accessToken={session.accessToken}
            plans={plans}
            features={features}
          />
        </div>
      </PageMotion>
    </>
  );
}

import { apiClient } from "@/lib/api-client";
import { loadAdmin, requireAdminSession } from "@/lib/load-admin";
import { Header } from "@/components/layout/header";
import { PageMotion } from "@/components/motion/page-motion";
import { ErrorBanner } from "@/components/shared/error-banner";
import { ObservabilityOverview } from "@/components/observability/overview";
import { ObservabilityTabs, RangePicker, rangeFromPreset } from "@/components/observability/shared";
import { isAiAdminRole } from "@/lib/roles";

export default async function ObservabilityPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const session = await requireAdminSession();
  const params = await searchParams;
  const range = rangeFromPreset(params.range);
  const loaded = await loadAdmin(() =>
    apiClient.getObservabilityOverview(session.accessToken, { from: range.from, to: range.to }),
  );
  const aggregateOnly = isAiAdminRole(session.user.role);

  return (
    <>
      <Header
        title="AI Observability"
        description="Every AI execution: stages, models, latency, failures and estimated cost."
      />
      <ObservabilityTabs active="overview" aggregateOnly={aggregateOnly} />
      <PageMotion>
        <div className="space-y-4 p-6">
          <div className="flex justify-end">
            <RangePicker basePath="/observability" active={range.key} />
          </div>
          {loaded.ok ? (
            <ObservabilityOverview data={loaded.data} aggregateOnly={aggregateOnly} />
          ) : (
            <ErrorBanner message={loaded.error} />
          )}
        </div>
      </PageMotion>
    </>
  );
}

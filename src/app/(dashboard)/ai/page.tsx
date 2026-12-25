import { apiClient } from "@/lib/api-client";
import { loadAdmin, requireAdminSession } from "@/lib/load-admin";
import { Header } from "@/components/layout/header";
import { PageMotion } from "@/components/motion/page-motion";
import { AiDashboard } from "@/components/ai/ai-dashboard";
import { ErrorBanner } from "@/components/shared/error-banner";
import { isAiAdminRole } from "@/lib/roles";

export default async function AiPage() {
  const session = await requireAdminSession();
  const loaded = await loadAdmin(() => apiClient.getAiOverview(session.accessToken));
  const aggregateOnly = isAiAdminRole(session.user.role);

  return (
    <>
      <Header
        title="AI Usage"
        description={
          aggregateOnly
            ? "Aggregate tokens, estimated spend, errors, and costs."
            : "Tokens, estimated OpenAI spend, and top users — for credit and cost planning."
        }
      />
      <PageMotion>
        <div className="p-6">
          {loaded.ok ? (
            <AiDashboard data={loaded.data} aggregateOnly={aggregateOnly} />
          ) : (
            <ErrorBanner message={loaded.error} />
          )}
        </div>
      </PageMotion>
    </>
  );
}

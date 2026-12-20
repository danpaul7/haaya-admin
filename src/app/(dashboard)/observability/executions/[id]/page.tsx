import { apiClient } from "@/lib/api-client";
import { loadAdmin, requireAdminSession } from "@/lib/load-admin";
import { Header } from "@/components/layout/header";
import { PageMotion } from "@/components/motion/page-motion";
import { ErrorBanner } from "@/components/shared/error-banner";
import { ExecutionDetail } from "@/components/observability/execution-detail";
import { ObservabilityTabs } from "@/components/observability/shared";

export default async function ExecutionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdminSession();
  const { id } = await params;
  const loaded = await loadAdmin(() => apiClient.getTraceExecution(session.accessToken, id), {
    notFoundOn404: true,
  });

  return (
    <>
      <Header title="AI Observability" description="Execution timeline, stages and payload inspection." />
      <ObservabilityTabs active="executions" />
      <PageMotion>
        <div className="p-6">
          {loaded.ok ? (
            <ExecutionDetail data={loaded.data} accessToken={session.accessToken} />
          ) : (
            <ErrorBanner message={loaded.error} />
          )}
        </div>
      </PageMotion>
    </>
  );
}

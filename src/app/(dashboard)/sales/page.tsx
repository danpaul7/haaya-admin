import { apiClient } from "@/lib/api-client";
import { loadAdmin, requireAdminSession } from "@/lib/load-admin";
import { Header } from "@/components/layout/header";
import { PageMotion } from "@/components/motion/page-motion";
import { ErrorBanner } from "@/components/shared/error-banner";
import { SalesDashboard } from "@/components/sales/sales-dashboard";
import { isAiAdminRole } from "@/lib/roles";

export default async function SalesPage({
  searchParams,
}: {
  searchParams: Promise<{ sandbox?: string }>;
}) {
  const session = await requireAdminSession();
  const params = await searchParams;
  const includeSandbox = params.sandbox === "1";
  const loaded = await loadAdmin(() => apiClient.getSalesOverview(session.accessToken, { includeSandbox }));

  return (
    <>
      <Header
        title="Sales"
        description="Gross subscription revenue, AI cost, profit margin and working capital."
      />
      <PageMotion>
        <div className="p-6">
          {loaded.ok ? (
            <SalesDashboard data={loaded.data} aggregateOnly={isAiAdminRole(session.user.role)} />
          ) : (
            <ErrorBanner message={loaded.error} />
          )}
        </div>
      </PageMotion>
    </>
  );
}

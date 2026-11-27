import { apiClient } from "@/lib/api-client";
import { loadAdmin, requireAdminSession } from "@/lib/load-admin";
import { Header } from "@/components/layout/header";
import { PageMotion } from "@/components/motion/page-motion";
import { UserDetailView } from "@/components/users/user-detail-card";
import { ErrorBanner } from "@/components/shared/error-banner";
import { userName } from "@/lib/utils";

export default async function UserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireAdminSession();
  const { id } = await params;

  const loaded = await loadAdmin(() => apiClient.getUser(session.accessToken, id), {
    notFoundOn404: true,
  });

  if (!loaded.ok) {
    return (
      <>
        <Header title="User" description="Member dossier" />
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
      <Header title={userName(loaded.data.user)} description="Member dossier" />
      <PageMotion>
        <div className="p-6">
          <UserDetailView data={loaded.data} accessToken={session.accessToken} />
        </div>
      </PageMotion>
    </>
  );
}

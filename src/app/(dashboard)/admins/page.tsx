import Link from "next/link";
import { apiClient } from "@/lib/api-client";
import { loadAdmin, requireAdminSession } from "@/lib/load-admin";
import { Header } from "@/components/layout/header";
import { PageMotion } from "@/components/motion/page-motion";
import { AdminsTable } from "@/components/admins/admins-table";
import { CreateAdminDialog } from "@/components/admins/create-admin-dialog";
import { AdminsToolbar } from "@/components/admins/admins-toolbar";
import { ErrorBanner } from "@/components/shared/error-banner";
import { Button } from "@/components/ui/button";

export default async function AdminsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; page?: string }>;
}) {
  const session = await requireAdminSession();
  const params = await searchParams;
  const page = params.page ? Number(params.page) : 1;

  const loaded = await loadAdmin(() =>
    apiClient.listAdmins(session.accessToken, { search: params.search, page, limit: 20 }),
  );

  if (!loaded.ok) {
    return (
      <>
        <Header title="Admins" description="People who can sign in to Haaya Nutrition Admin." />
        <PageMotion>
          <div className="p-6">
            <ErrorBanner message={loaded.error} />
          </div>
        </PageMotion>
      </>
    );
  }

  const data = loaded.data;
  const totalPages = Math.max(1, Math.ceil(data.total / data.limit));
  const qs = (p: number) => {
    const q = new URLSearchParams();
    if (params.search) q.set("search", params.search);
    if (p > 1) q.set("page", String(p));
    const s = q.toString();
    return s ? `/admins?${s}` : "/admins";
  };

  return (
    <>
      <Header title="Admins" description="People who can sign in to Haaya Nutrition Admin." />
      <PageMotion>
        <div className="p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{data.total}</span> admin
              {data.total !== 1 ? "s" : ""}
            </p>
            <CreateAdminDialog accessToken={session.accessToken} />
          </div>
          <AdminsToolbar search={params.search} />
          <AdminsTable
            admins={data.users}
            accessToken={session.accessToken}
            currentUserId={session.user.id}
            hasFilters={Boolean(params.search)}
          />
          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
              <span>
                Page {data.page} of {totalPages}
              </span>
              <div className="flex gap-2">
                {data.page > 1 ? (
                  <Button variant="outline" size="sm" asChild>
                    <Link href={qs(data.page - 1)}>Previous</Link>
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" disabled>
                    Previous
                  </Button>
                )}
                {data.page < totalPages ? (
                  <Button variant="outline" size="sm" asChild>
                    <Link href={qs(data.page + 1)}>Next</Link>
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" disabled>
                    Next
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </PageMotion>
    </>
  );
}

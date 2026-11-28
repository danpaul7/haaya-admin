import Link from "next/link";
import { apiClient } from "@/lib/api-client";
import { loadAdmin, requireAdminSession } from "@/lib/load-admin";
import { Header } from "@/components/layout/header";
import { PageMotion } from "@/components/motion/page-motion";
import { UsersTable } from "@/components/users/users-table";
import { UsersToolbar } from "@/components/users/users-toolbar";
import { CreateUserDialog } from "@/components/users/create-user-dialog";
import { ErrorBanner } from "@/components/shared/error-banner";
import { Button } from "@/components/ui/button";

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; page?: string; plan?: string; status?: string }>;
}) {
  const session = await requireAdminSession();
  const params = await searchParams;
  const page = params.page ? Number(params.page) : 1;

  const loaded = await loadAdmin(() =>
    apiClient.listUsers(session.accessToken, {
      search: params.search,
      page,
      plan: params.plan,
      status: params.status,
    }),
  );

  if (!loaded.ok) {
    return (
      <>
        <Header
          title={params.status === "deleted" ? "Trash" : "Users"}
          description={
            params.status === "deleted"
              ? "Deleted accounts kept for admin review."
              : "Everyone who has joined Haaya Nutrition."
          }
        />
        <PageMotion>
          <div className="p-6">
            <ErrorBanner message={loaded.error} />
          </div>
        </PageMotion>
      </>
    );
  }

  const data = loaded.data;
  const isTrash = params.status === "deleted";
  const totalPages = Math.max(1, Math.ceil(data.total / data.limit));
  const qs = (p: number) => {
    const q = new URLSearchParams();
    if (params.search) q.set("search", params.search);
    if (params.plan) q.set("plan", params.plan);
    if (params.status) q.set("status", params.status);
    if (p > 1) q.set("page", String(p));
    const s = q.toString();
    return s ? `/users?${s}` : "/users";
  };

  return (
    <>
      <Header
        title={isTrash ? "Trash" : "Users"}
        description={
          isTrash
            ? "Deleted accounts kept for admin review. Status shows as Deleted."
            : "Everyone who has joined Haaya Nutrition. Soft-deleted accounts live in Trash."
        }
      />
      <PageMotion>
        <div className="p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{data.total}</span>{" "}
              {isTrash ? "deleted account" : "user"}
              {data.total !== 1 ? "s" : ""}
              {params.plan ? ` on ${params.plan}` : ""}
            </p>
            {!isTrash ? <CreateUserDialog accessToken={session.accessToken} /> : null}
          </div>
          <UsersToolbar search={params.search} plan={params.plan} status={params.status} />
          <UsersTable
            users={data.users}
            hasFilters={Boolean(params.search || params.plan || params.status)}
            showDeletedAt={isTrash}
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

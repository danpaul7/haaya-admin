import Link from "next/link";
import { apiClient } from "@/lib/api-client";
import { loadAdmin, requireAdminSession } from "@/lib/load-admin";
import { Header } from "@/components/layout/header";
import { PageMotion } from "@/components/motion/page-motion";
import { ReportsTable } from "@/components/reports/reports-table";
import { ErrorBanner } from "@/components/shared/error-banner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ChatReportStatus } from "@/types/api";

const TITLE = "Chat Reports";
const DESCRIPTION = "Coach replies that users flagged from the app.";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>;
}) {
  const session = await requireAdminSession();
  const params = await searchParams;
  const status: ChatReportStatus = params.status === "resolved" ? "resolved" : "open";
  const page = params.page ? Math.max(1, Number(params.page) || 1) : 1;

  const loaded = await loadAdmin(() =>
    apiClient.listChatReports(session.accessToken, { status, page, limit: 20 }),
  );

  if (!loaded.ok) {
    return (
      <>
        <Header title={TITLE} description={DESCRIPTION} />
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
  const qs = (s: ChatReportStatus, p = 1) => {
    const q = new URLSearchParams();
    if (s !== "open") q.set("status", s);
    if (p > 1) q.set("page", String(p));
    const str = q.toString();
    return str ? `/reports?${str}` : "/reports";
  };

  return (
    <>
      <Header title={TITLE} description={DESCRIPTION} />
      <PageMotion>
        <div className="p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-1 rounded-lg border border-border p-1">
              {(["open", "resolved"] as const).map((s) => (
                <Link
                  key={s}
                  href={qs(s)}
                  className={cn(
                    "rounded-md px-3 py-1 text-sm capitalize transition-colors",
                    s === status ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {s}
                </Link>
              ))}
            </div>
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{data.total}</span> {status} report
              {data.total !== 1 ? "s" : ""}
            </p>
          </div>
          <ReportsTable reports={data.items} accessToken={session.accessToken} />
          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
              <span>
                Page {data.page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" asChild={data.page > 1} disabled={data.page <= 1}>
                  {data.page > 1 ? <Link href={qs(status, data.page - 1)}>Previous</Link> : "Previous"}
                </Button>
                <Button variant="outline" size="sm" asChild={data.page < totalPages} disabled={data.page >= totalPages}>
                  {data.page < totalPages ? <Link href={qs(status, data.page + 1)}>Next</Link> : "Next"}
                </Button>
              </div>
            </div>
          )}
        </div>
      </PageMotion>
    </>
  );
}

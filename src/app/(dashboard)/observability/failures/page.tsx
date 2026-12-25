import Link from "next/link";
import { apiClient } from "@/lib/api-client";
import { loadAdmin, requireAdminSession } from "@/lib/load-admin";
import { Header } from "@/components/layout/header";
import { PageMotion } from "@/components/motion/page-motion";
import { ErrorBanner } from "@/components/shared/error-banner";
import { Card, CardContent } from "@/components/ui/card";
import {
  ObservabilityTabs,
  RangePicker,
  formatTimestamp,
  rangeFromPreset,
} from "@/components/observability/shared";
import { isAiAdminRole } from "@/lib/roles";

export default async function ObservabilityFailuresPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const session = await requireAdminSession();
  const params = await searchParams;
  const range = rangeFromPreset(params.range);
  const loaded = await loadAdmin(() =>
    apiClient.getTraceFailures(session.accessToken, { from: range.from, to: range.to }),
  );
  const aggregateOnly = isAiAdminRole(session.user.role);

  return (
    <>
      <Header
        title="AI Observability"
        description="Failures grouped by stage, error type and normalised message."
      />
      <ObservabilityTabs active="failures" aggregateOnly={aggregateOnly} />
      <PageMotion>
        <div className="space-y-4 p-6">
          <div className="flex justify-end">
            <RangePicker basePath="/observability/failures" active={range.key} />
          </div>
          {!loaded.ok ? (
            <ErrorBanner message={loaded.error} />
          ) : loaded.data.groups.length === 0 ? (
            <Card>
              <CardContent className="p-10 text-center text-sm text-muted-foreground">
                No failed stages in this range.
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-0">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <tr className="border-b border-border">
                      <th className="px-5 py-2 font-medium">Stage</th>
                      <th className="px-3 py-2 font-medium">Error</th>
                      <th className="px-3 py-2 text-right font-medium">Count</th>
                      <th className="px-3 py-2 font-medium">Last seen</th>
                      <th className="px-5 py-2 font-medium">Examples</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loaded.data.groups.map((group) => (
                      <tr key={group.key} className="border-b border-border/60 align-top last:border-0">
                        <td className="px-5 py-3">
                          <div className="font-mono text-xs">{group.stage}</div>
                          <div className="mt-0.5 text-[11px] text-muted-foreground">
                            {group.spanType}
                            {group.services.length ? ` · ${group.services.join(", ")}` : ""}
                            {group.models.length ? ` · ${group.models.join(", ")}` : ""}
                          </div>
                        </td>
                        <td className="max-w-md px-3 py-3">
                          <div className="text-xs font-medium text-destructive">{group.errorType}</div>
                          <div className="mt-0.5 break-words text-xs text-muted-foreground">{group.message}</div>
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums">{group.count}</td>
                        <td className="whitespace-nowrap px-3 py-3 text-xs text-muted-foreground">
                          {formatTimestamp(group.lastSeen)}
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex flex-col gap-0.5">
                            {aggregateOnly || group.sampleExecutionIds.length === 0 ? (
                              <span className="text-[11px] text-muted-foreground">—</span>
                            ) : (
                              group.sampleExecutionIds.map((id) => (
                                <Link
                                  key={id}
                                  href={`/observability/executions/${id}`}
                                  className="font-mono text-[11px] text-success hover:underline"
                                >
                                  {id}
                                </Link>
                              ))
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}
        </div>
      </PageMotion>
    </>
  );
}

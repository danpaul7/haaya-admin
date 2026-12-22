"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { ChatReport } from "@/types/api";
import { apiClient } from "@/lib/api-client";
import { formatRelative } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const REASON_LABELS: Record<ChatReport["reason"], string> = {
  inaccurate: "Inaccurate",
  unsafe: "Unsafe",
  not_helpful: "Not helpful",
  other: "Other",
};

export function ReportsTable({
  reports,
  accessToken,
}: {
  reports: ChatReport[];
  accessToken: string;
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);

  const setStatus = async (report: ChatReport, status: ChatReport["status"]) => {
    setBusyId(report.id);
    try {
      await apiClient.updateChatReport(accessToken, report.id, status);
      toast.success(status === "resolved" ? "Report resolved" : "Report reopened");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusyId(null);
    }
  };

  if (reports.length === 0) {
    return (
      <div className="rounded-xl border border-border py-16 text-center text-sm text-muted-foreground">
        No reports here.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-white/10">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/30 text-left">
            <th className="px-4 py-3 font-medium text-muted-foreground">Coach reply</th>
            <th className="px-4 py-3 font-medium text-muted-foreground">Reason</th>
            <th className="hidden px-4 py-3 font-medium text-muted-foreground md:table-cell">Reported by</th>
            <th className="hidden px-4 py-3 font-medium text-muted-foreground md:table-cell">When</th>
            <th className="px-4 py-3 text-right font-medium text-muted-foreground">Actions</th>
          </tr>
        </thead>
        <tbody>
          {reports.map((report) => (
            <tr key={report.id} className="border-b border-border align-top last:border-0 hover:bg-muted/20">
              <td className="max-w-xl px-4 py-3">
                <p className="line-clamp-4 whitespace-pre-wrap">{report.messageContent}</p>
                {report.note ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">User note:</span> {report.note}
                  </p>
                ) : null}
              </td>
              <td className="px-4 py-3">
                <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-700">
                  {REASON_LABELS[report.reason]}
                </span>
              </td>
              <td className="hidden px-4 py-3 md:table-cell">
                {report.userEmail ? (
                  <Link href={`/users?search=${encodeURIComponent(report.userEmail)}`} className="hover:underline">
                    {report.userEmail}
                  </Link>
                ) : (
                  <span className="text-muted-foreground">Deleted account</span>
                )}
              </td>
              <td className="hidden px-4 py-3 text-muted-foreground md:table-cell">
                {formatRelative(report.createdAt)}
              </td>
              <td className="px-4 py-3 text-right">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busyId === report.id}
                  onClick={() => setStatus(report, report.status === "open" ? "resolved" : "open")}
                >
                  {report.status === "open" ? "Resolve" : "Reopen"}
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

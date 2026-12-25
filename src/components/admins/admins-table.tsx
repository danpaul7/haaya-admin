"use client";

import type { User } from "@/types/api";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/shared/plan-badge";
import { formatRelative, initials, userName } from "@/lib/utils";
import { AdminActions } from "@/components/admins/admin-actions";

export function AdminsTable({
  admins,
  accessToken,
  currentUserId,
  hasFilters,
}: {
  admins: User[];
  accessToken: string;
  currentUserId?: string;
  hasFilters?: boolean;
}) {
  if (admins.length === 0) {
    return (
      <div className="rounded-xl border border-border py-16 text-center text-sm text-muted-foreground">
        {hasFilters
          ? "No admins match this search."
          : "No admin accounts yet. Add one to share console access."}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-white/10">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/30 text-left">
            <th className="px-4 py-3 font-medium text-muted-foreground">Admin</th>
            <th className="px-4 py-3 font-medium text-muted-foreground">Status</th>
            <th className="hidden px-4 py-3 font-medium text-muted-foreground md:table-cell">
              Last active
            </th>
            <th className="px-4 py-3 text-right font-medium text-muted-foreground">Actions</th>
          </tr>
        </thead>
        <tbody>
          {admins.map((admin) => (
            <tr key={admin.id} className="border-b border-border last:border-0 hover:bg-muted/20">
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback>{initials(userName(admin))}</AvatarFallback>
                  </Avatar>
                  <span>
                    <span className="block font-medium">
                      {userName(admin)}
                      {currentUserId === admin.id && (
                        <span className="ml-2 text-xs font-normal text-muted-foreground">you</span>
                      )}
                    </span>
                    <span className="block text-xs text-muted-foreground">{admin.email}</span>
                  </span>
                </div>
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={admin.status} />
                {admin.role === "ai_admin" ? (
                  <span className="ml-1.5 rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-medium text-sky-700">
                    AI Admin
                  </span>
                ) : null}
                {admin.adminPermissions?.includes("ai_payloads") ? (
                  <span className="ml-1.5 rounded-full bg-violet-500/15 px-2 py-0.5 text-[10px] font-medium text-violet-700">
                    AI payloads
                  </span>
                ) : null}
              </td>
              <td className="hidden px-4 py-3 text-muted-foreground md:table-cell">
                {formatRelative(admin.lastActiveAt)}
              </td>
              <td className="px-4 py-3">
                <AdminActions
                  admin={admin}
                  accessToken={accessToken}
                  currentUserId={currentUserId}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

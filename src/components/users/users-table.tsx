"use client";

import type { User } from "@/types/api";
import Link from "next/link";
import { PlanBadge, StatusBadge } from "@/components/shared/plan-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { formatRelative, initials, userName } from "@/lib/utils";

export function UsersTable({
  users,
  hasFilters,
  showDeletedAt,
}: {
  users: User[];
  hasFilters?: boolean;
  showDeletedAt?: boolean;
}) {
  if (users.length === 0) {
    return (
      <div className="rounded-xl border border-border py-16 text-center text-sm text-muted-foreground">
        {showDeletedAt
          ? "Trash is empty."
          : hasFilters
            ? "No users match these filters."
            : "No users yet."}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/30 text-left">
            <th className="px-4 py-3 font-medium text-muted-foreground">User</th>
            <th className="px-4 py-3 font-medium text-muted-foreground">Plan</th>
            <th className="px-4 py-3 font-medium text-muted-foreground">Status</th>
            <th className="hidden px-4 py-3 font-medium text-muted-foreground md:table-cell">Age</th>
            <th className="hidden px-4 py-3 font-medium text-muted-foreground lg:table-cell">Country</th>
            <th className="px-4 py-3 font-medium text-muted-foreground">
              {showDeletedAt ? "Deleted" : "Last active"}
            </th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id} className="border-b border-border last:border-0 hover:bg-muted/20">
              <td className="px-4 py-3">
                <Link href={`/users/${user.id}`} className="flex items-center gap-3">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback>{initials(userName(user))}</AvatarFallback>
                  </Avatar>
                  <span>
                    <span className="block font-medium hover:underline">{userName(user)}</span>
                    <span className="block text-xs text-muted-foreground">{user.email}</span>
                  </span>
                </Link>
              </td>
              <td className="px-4 py-3">
                <PlanBadge plan={user.plan} />
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={user.status} />
              </td>
              <td className="hidden px-4 py-3 text-muted-foreground md:table-cell">
                {user.profile?.age ?? "—"}
              </td>
              <td className="hidden px-4 py-3 text-muted-foreground lg:table-cell">
                {user.profile?.country ?? "—"}
              </td>
              <td className="px-4 py-3 text-muted-foreground">
                {formatRelative(showDeletedAt ? user.deletedAt ?? user.updatedAt : user.lastActiveAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

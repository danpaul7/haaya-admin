"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const PLAN_CHIPS = [
  { value: "", label: "All plans" },
  { value: "free", label: "Free" },
  { value: "plus", label: "Plus" },
  { value: "pro", label: "Pro" },
];

const STATUS_CHIPS = [
  { value: "", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "suspended", label: "Suspended" },
  { value: "deleted", label: "Trash" },
];

function href(base: Record<string, string | undefined>, patch: Record<string, string | undefined>) {
  const next = { ...base, ...patch };
  const qs = new URLSearchParams();
  Object.entries(next).forEach(([k, v]) => {
    if (v) qs.set(k, v);
  });
  const s = qs.toString();
  return s ? `/users?${s}` : "/users";
}

export function UsersToolbar({
  search,
  plan,
  status,
}: {
  search?: string;
  plan?: string;
  status?: string;
}) {
  const router = useRouter();
  const current = { search, plan, status };

  return (
    <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <form
        className="w-full max-w-sm"
        onSubmit={(e) => {
          e.preventDefault();
          const q = new FormData(e.currentTarget).get("search")?.toString() ?? "";
          router.push(href(current, { search: q || undefined }));
        }}
      >
        <Input name="search" defaultValue={search} placeholder="Search name or email…" />
      </form>

      <div className="flex flex-wrap gap-2">
        {PLAN_CHIPS.map((chip) => (
          <Link
            key={chip.value || "all-plans"}
            href={href(current, { plan: chip.value || undefined })}
            className={cn(
              "rounded-full border px-3 py-1 text-xs transition-colors",
              (plan ?? "") === chip.value
                ? "border-success/40 bg-success/15 text-success"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            {chip.label}
          </Link>
        ))}
        <span className="mx-1 h-5 w-px bg-border" />
        {STATUS_CHIPS.map((chip) => (
          <Link
            key={chip.value || "all-status"}
            href={href(current, { status: chip.value || undefined })}
            className={cn(
              "rounded-full border px-3 py-1 text-xs transition-colors",
              (status ?? "") === chip.value
                ? "border-border bg-muted text-foreground"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            {chip.label}
          </Link>
        ))}
      </div>
    </div>
  );
}

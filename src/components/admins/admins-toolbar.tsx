"use client";

import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";

export function AdminsToolbar({ search }: { search?: string }) {
  const router = useRouter();

  return (
    <form
      className="mb-5 w-full max-w-sm"
      onSubmit={(e) => {
        e.preventDefault();
        const q = new FormData(e.currentTarget).get("search")?.toString().trim() ?? "";
        router.push(q ? `/admins?search=${encodeURIComponent(q)}` : "/admins");
      }}
    >
      <Input name="search" defaultValue={search} placeholder="Search name or email…" />
    </form>
  );
}

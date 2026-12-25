import { unstable_noStore as noStore } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ApiError, isForbidden, isUnauthorized } from "@/lib/api-error";

export async function requireAdminSession() {
  const session = await getServerSession(authOptions);
  if (!session?.accessToken) redirect("/login");
  return session;
}

export async function loadAdmin<T>(
  fn: () => Promise<T>,
  options: { notFoundOn404?: boolean } = {},
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  noStore();
  try {
    return { ok: true, data: await fn() };
  } catch (err) {
    if (isUnauthorized(err)) redirect("/login");
    if (isForbidden(err)) {
      return { ok: false, error: "You do not have permission to view this data." };
    }
    if (options.notFoundOn404 && err instanceof ApiError && err.status === 404) {
      notFound();
    }
    return { ok: false, error: err instanceof Error ? err.message : "Request failed" };
  }
}

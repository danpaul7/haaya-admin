import { getServerSession } from "next-auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { Sidebar } from "@/components/layout/sidebar";
import { isAiAdminAllowedPath, isAiAdminRole } from "@/lib/roles";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session?.accessToken) redirect("/login");

  const pathname = (await headers()).get("x-pathname") ?? "";
  if (isAiAdminRole(session.user.role) && pathname && !isAiAdminAllowedPath(pathname)) {
    redirect("/forbidden");
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex min-h-screen min-w-0 flex-1 flex-col">{children}</main>
    </div>
  );
}

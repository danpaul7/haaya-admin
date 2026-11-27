import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { Sidebar } from "@/components/layout/sidebar";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session?.accessToken) redirect("/login");

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex min-h-screen min-w-0 flex-1 flex-col">{children}</main>
    </div>
  );
}

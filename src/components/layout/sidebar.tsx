"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  Activity,
  CreditCard,
  Flag,
  Cpu,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  Shield,
  TrendingUp,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { navHrefsForRole } from "@/lib/nav";
import { isFullAdminRole } from "@/lib/roles";

const statusUrl =
  process.env.NEXT_PUBLIC_STATUS_URL ||
  `${(process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4101").replace(/\/$/, "")}/status`;

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  external?: boolean;
};

const items: NavItem[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/users", label: "Users", icon: Users },
  { href: "/subscriptions/plans", label: "Plans", icon: CreditCard },
  { href: "/sales", label: "Sales", icon: TrendingUp },
  { href: "/ai", label: "AI Usage", icon: Cpu },
  { href: "/observability", label: "AI Observability", icon: Activity },
  { href: "/reports", label: "Chat Reports", icon: Flag },
  { href: "/admins", label: "Admins", icon: Shield },
  {
    href: statusUrl,
    label: "Service Health",
    icon: HeartPulse,
    external: true,
  },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Sidebar() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const role = session?.user?.role;
  const fullAdmin = status === "authenticated" && isFullAdminRole(role);
  const allowed = new Set<string>(navHrefsForRole(fullAdmin ? "admin" : "ai_admin"));
  const visible = items.filter((item) => {
    if (item.external) return fullAdmin;
    return allowed.has(item.href);
  });

  return (
    <aside className="flex h-screen w-[200px] shrink-0 flex-col border-r border-border bg-sidebar text-sidebar-foreground shadow-[1px_0_0_rgba(24,24,27,0.02)]">
      <div className="flex h-14 items-center gap-2.5 px-4">
        <div className="flex h-7 w-7 items-center justify-center rounded-md border border-border bg-brand-muted overflow-hidden p-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/haaya-logo.png" alt="" className="h-full w-full object-cover" />
        </div>
        <span className="text-sm font-semibold tracking-tight text-foreground">Haaya Nutrition</span>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 py-2">
        {visible.map(({ href, label, icon: Icon, external }) => {
          const active = !external && isActive(pathname, href);
          const className = cn(
            "flex items-center gap-2.5 rounded-md py-1.5 pl-3 pr-2 text-sm transition-colors",
            active
              ? "nav-active border-l-2 border-success bg-brand-muted/60 text-foreground"
              : "border-l-2 border-transparent text-muted-foreground hover:bg-muted/40 hover:text-foreground",
          );
          const content = (
            <>
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{label}</span>
            </>
          );

          if (external) {
            return (
              <a
                key={href}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className={className}
              >
                {content}
              </a>
            );
          }

          return (
            <Link key={href} href={href} className={className}>
              {content}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border p-2">
        <Link
          href="/logout"
          className="flex items-center gap-2.5 rounded-md py-1.5 pl-3 pr-2 text-sm text-muted-foreground transition-colors hover:bg-muted/40 hover:text-foreground"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Sign out</span>
        </Link>
      </div>
    </aside>
  );
}

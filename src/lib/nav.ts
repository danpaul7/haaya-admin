import { isAiAdminRole } from "./roles";

export const FULL_ADMIN_NAV_HREFS = [
  "/",
  "/users",
  "/subscriptions/plans",
  "/sales",
  "/ai",
  "/observability",
  "/reports",
  "/admins",
] as const;

export const AI_ADMIN_NAV_HREFS = ["/", "/sales", "/ai", "/observability"] as const;

export function navHrefsForRole(role?: string | null): readonly string[] {
  return isAiAdminRole(role) ? AI_ADMIN_NAV_HREFS : FULL_ADMIN_NAV_HREFS;
}

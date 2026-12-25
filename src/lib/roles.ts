export type ConsoleRole = "admin" | "ai_admin";
export type UserRole = "user" | ConsoleRole;

export const AI_ADMIN_SESSION_MS = 7 * 24 * 60 * 60 * 1000;

export function isConsoleRole(role: string | undefined | null): role is ConsoleRole {
  return role === "admin" || role === "ai_admin";
}

export function isAiAdminRole(role: string | undefined | null): boolean {
  return role === "ai_admin";
}

export function isFullAdminRole(role: string | undefined | null): boolean {
  return role === "admin";
}

const AI_ADMIN_ALLOWED_PREFIXES = ["/", "/sales", "/ai", "/observability", "/forbidden", "/logout"];

export function isAiAdminAllowedPath(pathname: string): boolean {
  if (pathname === "/") return true;
  if (pathname === "/observability" || pathname.startsWith("/observability/failures")) return true;
  return AI_ADMIN_ALLOWED_PREFIXES.some(
    (prefix) => prefix !== "/" && prefix !== "/observability" && (pathname === prefix || pathname.startsWith(`${prefix}/`)),
  );
}

export function isAiAdminSessionExpired(sessionExpiresAt?: number, now = Date.now()): boolean {
  return typeof sessionExpiresAt === "number" && now >= sessionExpiresAt;
}

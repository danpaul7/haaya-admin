import { describe, expect, it } from "vitest";
import {
  AI_ADMIN_SESSION_MS,
  isAiAdminAllowedPath,
  isAiAdminSessionExpired,
  isConsoleRole,
} from "../src/lib/roles";
import { AI_ADMIN_NAV_HREFS, FULL_ADMIN_NAV_HREFS, navHrefsForRole } from "../src/lib/nav";

describe("AI Admin UI authorization", () => {
  it("keeps the existing full-admin navigation", () => {
    expect(navHrefsForRole("admin")).toEqual(FULL_ADMIN_NAV_HREFS);
    expect(navHrefsForRole(undefined)).toEqual(FULL_ADMIN_NAV_HREFS);
  });

  it("restricts AI Admin navigation to aggregate analytics", () => {
    expect(navHrefsForRole("ai_admin")).toEqual(AI_ADMIN_NAV_HREFS);
    expect(navHrefsForRole("ai_admin")).not.toContain("/users");
    expect(navHrefsForRole("ai_admin")).not.toContain("/admins");
    expect(navHrefsForRole("ai_admin")).not.toContain("/reports");
  });

  it("allows AI Admin analytics routes and denies user, billing, and role pages", () => {
    expect(isAiAdminAllowedPath("/")).toBe(true);
    expect(isAiAdminAllowedPath("/sales")).toBe(true);
    expect(isAiAdminAllowedPath("/ai")).toBe(true);
    expect(isAiAdminAllowedPath("/observability")).toBe(true);
    expect(isAiAdminAllowedPath("/observability/failures")).toBe(true);
    expect(isAiAdminAllowedPath("/forbidden")).toBe(true);
    expect(isAiAdminAllowedPath("/logout")).toBe(true);

    expect(isAiAdminAllowedPath("/users")).toBe(false);
    expect(isAiAdminAllowedPath("/users/abc")).toBe(false);
    expect(isAiAdminAllowedPath("/admins")).toBe(false);
    expect(isAiAdminAllowedPath("/reports")).toBe(false);
    expect(isAiAdminAllowedPath("/subscriptions/plans")).toBe(false);
    expect(isAiAdminAllowedPath("/observability/executions")).toBe(false);
    expect(isAiAdminAllowedPath("/observability/executions/HAI-01")).toBe(false);
  });

  it("accepts both console roles at login and rejects product users", () => {
    expect(isConsoleRole("admin")).toBe(true);
    expect(isConsoleRole("ai_admin")).toBe(true);
    expect(isConsoleRole("user")).toBe(false);
  });
});

describe("AI Admin session lifetime", () => {
  it("expires at the absolute 7-day mark and survives a simulated reload before then", () => {
    const started = Date.now();
    const expires = started + AI_ADMIN_SESSION_MS;
    expect(isAiAdminSessionExpired(expires, started + 60_000)).toBe(false);
    expect(isAiAdminSessionExpired(expires, started + AI_ADMIN_SESSION_MS - 1)).toBe(false);
    expect(isAiAdminSessionExpired(expires, expires)).toBe(true);
    expect(isAiAdminSessionExpired(expires, expires + 1)).toBe(true);
  });

  it("does not treat a missing expiry as expired so existing admin sessions stay unchanged", () => {
    expect(isAiAdminSessionExpired(undefined)).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import type { AuthenticatedProfile } from "@/shared/types/auth";
import { helpBackTarget, helpHref, nextHelpSearch, sanitizeBack } from "./help-url";

function profile(overrides: Partial<AuthenticatedProfile>): AuthenticatedProfile {
  return {
    authIdentityId: "auth-1",
    profileType: "staff",
    profileId: "profile-1",
    email: "a@b.cl",
    firstName: "Ana",
    lastName: "Pérez",
    restaurantId: "rest-1",
    branchRoles: [{ branchId: "b1", branchName: "Centro", role: "WAITER" }],
    ...overrides,
  };
}

describe("sanitizeBack", () => {
  it("accepts in-app paths", () => {
    expect(sanitizeBack("/staff/kitchen")).toBe("/staff/kitchen");
    expect(sanitizeBack("/admin")).toBe("/admin");
    expect(sanitizeBack("/r/casa-pepe/login")).toBe("/r/casa-pepe/login");
    expect(sanitizeBack("/qr?table=abc123")).toBe("/qr?table=abc123");
  });

  it("rejects anything that could leave the site or is unknown", () => {
    expect(sanitizeBack(null)).toBeNull();
    expect(sanitizeBack("")).toBeNull();
    expect(sanitizeBack("https://evil.example")).toBeNull();
    expect(sanitizeBack("//evil.example")).toBeNull();
    expect(sanitizeBack("/staff//evil.example")).toBeNull();
    expect(sanitizeBack("/staff\\evil")).toBeNull();
    expect(sanitizeBack("/other")).toBeNull();
    expect(sanitizeBack("/staffing")).toBeNull();
    expect(sanitizeBack("javascript:alert(1)")).toBeNull();
  });
});

describe("nextHelpSearch", () => {
  it("sets, replaces and removes params while keeping the rest", () => {
    expect(nextHelpSearch("?back=%2Fstaff", { q: "cuenta" })).toBe(
      "?back=%2Fstaff&q=cuenta",
    );
    expect(nextHelpSearch("?q=a&audience=waiter", { q: "b", audience: null })).toBe(
      "?q=b",
    );
    expect(nextHelpSearch("?a=x", { a: null })).toBe("");
    expect(nextHelpSearch("", { q: "" })).toBe("");
  });
});

describe("helpHref", () => {
  it("builds the help center link without the locale", () => {
    expect(helpHref({})).toBe("/ayuda");
    expect(helpHref({ a: "waiter.close-bill", back: "/staff" })).toBe(
      "/ayuda?a=waiter.close-bill&back=%2Fstaff",
    );
    expect(helpHref({ q: "cuenta dividida" })).toBe("/ayuda?q=cuenta+dividida");
  });
});

describe("helpBackTarget", () => {
  it("sends each session type to its home", () => {
    expect(helpBackTarget(null)).toBe("home");
    expect(helpBackTarget(profile({}))).toBe("staff");
    expect(helpBackTarget(profile({ branchRoles: [] }))).toBe("admin");
    expect(helpBackTarget(profile({ profileType: "platform_admin" }))).toBe("admin");
  });
});

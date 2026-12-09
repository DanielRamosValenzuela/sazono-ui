import { describe, expect, it } from "vitest";
import { resolvePlatformRole } from "./platform-role";

describe("resolvePlatformRole", () => {
  it("is null without a session or for restaurant staff", () => {
    expect(resolvePlatformRole(null)).toBeNull();
    expect(resolvePlatformRole(undefined)).toBeNull();
    expect(resolvePlatformRole({ profileType: "staff", platformRole: "OWNER" })).toBeNull();
  });

  it("reads the role of a platform admin", () => {
    expect(resolvePlatformRole({ profileType: "platform_admin", platformRole: "SUPPORT" })).toBe("SUPPORT");
    expect(resolvePlatformRole({ profileType: "platform_admin", platformRole: "OWNER" })).toBe("OWNER");
  });

  it("treats a platform admin without platformRole as OWNER (older tokens)", () => {
    expect(resolvePlatformRole({ profileType: "platform_admin" })).toBe("OWNER");
  });
});

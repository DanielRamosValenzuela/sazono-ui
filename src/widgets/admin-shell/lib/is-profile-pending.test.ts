import { describe, expect, it } from "vitest";
import { isProfilePending } from "./is-profile-pending";

describe("isProfilePending", () => {
  it("waits for the profile when a token has no user yet (view-as tabs start without one)", () => {
    expect(isProfilePending({ accessToken: "t", user: null, userError: null })).toBe(true);
  });

  it("is done once the profile arrived", () => {
    expect(isProfilePending({ accessToken: "t", user: { id: 1 }, userError: null })).toBe(false);
  });

  it("stops waiting when the profile request failed, so the login screen can recover", () => {
    expect(isProfilePending({ accessToken: "t", user: null, userError: new Error("x") })).toBe(false);
  });

  it("does not wait without a session", () => {
    expect(isProfilePending({ accessToken: null, user: null, userError: null })).toBe(false);
  });
});

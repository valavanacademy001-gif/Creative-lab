import { describe, expect, it } from "vitest";
import { canAccessRouteRole, getHomeRouteForRole } from "@/lib/auth/rbac";

describe("Role-Based Access Control (RBAC)", () => {
  it("routes students cleanly to the Student Application portal", () => {
    expect(getHomeRouteForRole("student")).toBe("/student");
    expect(getHomeRouteForRole("admin")).toBe("/student");
  });

  it("prevents students from accessing admin-only privileges", () => {
    expect(canAccessRouteRole("student", ["student", "admin"])).toBe(true);
    expect(canAccessRouteRole("student", ["admin"])).toBe(false);
  });

  it("allows admins across protected portals", () => {
    expect(canAccessRouteRole("admin", ["admin"])).toBe(true);
    expect(canAccessRouteRole("admin", ["student", "admin"])).toBe(true);
  });
});

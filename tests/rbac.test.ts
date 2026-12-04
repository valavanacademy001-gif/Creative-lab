import { describe, expect, it } from "vitest";
import { canAccessRouteRole, getHomeRouteForRole } from "@/lib/auth/rbac";

describe("Role-Based Access Control (RBAC)", () => {
  it("routes each role to its dedicated portal", () => {
    expect(getHomeRouteForRole("student")).toBe("/student");
    expect(getHomeRouteForRole("trainer")).toBe("/trainer");
    expect(getHomeRouteForRole("admin")).toBe("/admin");
  });

  it("prevents students from accessing trainer or admin routes", () => {
    expect(canAccessRouteRole("student", ["student", "admin"])).toBe(true);
    expect(canAccessRouteRole("student", ["trainer", "admin"])).toBe(false);
    expect(canAccessRouteRole("student", ["admin"])).toBe(false);
  });

  it("allows trainers only in trainer routes and admins everywhere", () => {
    expect(canAccessRouteRole("trainer", ["trainer", "admin"])).toBe(true);
    expect(canAccessRouteRole("trainer", ["admin"])).toBe(false);
    expect(canAccessRouteRole("admin", ["admin"])).toBe(true);
    expect(canAccessRouteRole("admin", ["trainer", "admin"])).toBe(true);
  });
});

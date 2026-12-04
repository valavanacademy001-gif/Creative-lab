import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import type { Profile, UserRole } from "@/types/database";

export function getHomeRouteForRole(role: UserRole): string {
  switch (role) {
    case "admin":
      return "/admin";
    case "trainer":
      return "/trainer";
    case "student":
    default:
      return "/student";
  }
}

export function canAccessRouteRole(userRole: UserRole, requiredRoles: UserRole[]): boolean {
  return requiredRoles.includes(userRole);
}

export interface AuthContextResult {
  configured: boolean;
  userId: string | null;
  profile: Profile | null;
}

export async function getAuthContext(): Promise<AuthContextResult> {
  if (!isSupabaseConfigured()) {
    return { configured: false, userId: null, profile: null };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { configured: false, userId: null, profile: null };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { configured: true, userId: null, profile: null };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile) {
    return { configured: true, userId: user.id, profile: null };
  }

  return {
    configured: true,
    userId: user.id,
    profile: profile as Profile,
  };
}

export async function requireRole(allowedRoles: UserRole[]): Promise<{
  configured: boolean;
  profile: Profile | null;
}> {
  const ctx = await getAuthContext();
  if (!ctx.configured) {
    return { configured: false, profile: null };
  }

  if (!ctx.userId || !ctx.profile) {
    redirect("/auth/login");
  }

  if (ctx.profile.status !== "active") {
    redirect("/auth/login?error=account_suspended");
  }

  if (!canAccessRouteRole(ctx.profile.role, allowedRoles)) {
    redirect(getHomeRouteForRole(ctx.profile.role));
  }

  return { configured: true, profile: ctx.profile };
}

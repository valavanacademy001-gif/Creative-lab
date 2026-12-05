export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("your-project-ref")
  );
}

export function isServiceRoleConfigured(): boolean {
  return Boolean(
    isSupabaseConfigured() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      !process.env.SUPABASE_SERVICE_ROLE_KEY.includes("your-supabase-service-role-key")
  );
}

export function isPublicSignupEnabled(): boolean {
  return process.env.NEXT_PUBLIC_ENABLE_PUBLIC_SIGNUP === "true";
}

export function isAIConfigured(): boolean {
  return Boolean(process.env.AI_PROVIDER_API_KEY && process.env.AI_PROVIDER_API_KEY.trim().length > 0);
}

export function getMissingEnvReport(): {
  supabaseUrl: boolean;
  supabaseAnonKey: boolean;
  serviceRoleKey: boolean;
  qrSigningSecret: boolean;
  aiProviderKey: boolean;
} {
  return {
    supabaseUrl: Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
        !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("your-project-ref")
    ),
    supabaseAnonKey: Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
        !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY.includes("your-supabase-anon-key")
    ),
    serviceRoleKey: isServiceRoleConfigured(),
    qrSigningSecret: Boolean(
      process.env.QR_SIGNING_SECRET &&
        !process.env.QR_SIGNING_SECRET.includes("replace-with-secure")
    ),
    aiProviderKey: isAIConfigured(),
  };
}

/**
 * True only in the GitHub Pages demo build (static export, no server).
 * Set NEXT_PUBLIC_STATIC_DEMO=1 at build time — see scripts/build-static-demo.mjs.
 */
export function isStaticDemo(): boolean {
  return process.env.NEXT_PUBLIC_STATIC_DEMO === "1";
}

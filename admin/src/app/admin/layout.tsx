import React from "react";
import { requireRole } from "@/lib/auth/rbac";
import { PREVIEW_ADMIN_PROFILE } from "@/lib/preview/ui-preview-data";
import { AppShell } from "@/components/layout/AppShell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { configured, profile } = await requireRole(["admin"]);

  if (!configured) {
    return (
      <AppShell role="admin" profile={PREVIEW_ADMIN_PROFILE} previewMode>
        {children}
      </AppShell>
    );
  }

  return (
    <AppShell role="admin" profile={profile}>
      {children}
    </AppShell>
  );
}

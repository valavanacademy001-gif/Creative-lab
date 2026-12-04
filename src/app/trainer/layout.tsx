import React from "react";
import { requireRole } from "@/lib/auth/rbac";
import { PREVIEW_TRAINER_PROFILE } from "@/lib/preview/ui-preview-data";
import { AppShell } from "@/components/layout/AppShell";
import { PreviewModeBanner } from "@/components/ui/PreviewModeBanner";

export default async function TrainerLayout({ children }: { children: React.ReactNode }) {
  const { configured, profile } = await requireRole(["trainer", "admin"]);

  if (!configured) {
    return (
      <AppShell role="trainer" profile={PREVIEW_TRAINER_PROFILE} previewMode>
        <PreviewModeBanner role="trainer" />
        {children}
      </AppShell>
    );
  }

  return (
    <AppShell role="trainer" profile={profile}>
      {children}
    </AppShell>
  );
}

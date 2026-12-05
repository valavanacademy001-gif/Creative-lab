import { isSupabaseConfigured } from "@/lib/env";
import { QrScannerClient } from "@/components/student/QrScannerClient";

export default async function StudentQrPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const configured = isSupabaseConfigured();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Classroom QR Activity Join</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Scan your studio classroom QR code to check in and upload photographs or videos of
          physical creative activities.
        </p>
      </div>
      <QrScannerClient initialToken={token} previewMode={!configured} />
    </div>
  );
}

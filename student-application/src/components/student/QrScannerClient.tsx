"use client";

import React, { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { useSearchParams } from "next/navigation";
import { Camera, QrCode, Upload, CheckCircle2 } from "lucide-react";
import { AlertBanner, Button, Card } from "@/components/ui/DesignSystem";

export function QrScannerClient({
  initialToken,
  previewMode = false,
}: {
  initialToken?: string;
  previewMode?: boolean;
}) {
  // A QR deep link arrives as ?token=… on this page
  const urlToken = useSearchParams().get("token") ?? undefined;
  const [tokenOrCode, setTokenOrCode] = useState(
    initialToken || urlToken || (previewMode ? "VL-STUDIO" : "")
  );
  const [submissionText, setSubmissionText] = useState("");
  const [isGroup, setIsGroup] = useState(false);
  const [fileUrls, setFileUrls] = useState<string[]>([]);
  const [scanning, setScanning] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  async function startCameraScan() {
    setStatus(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setScanning(true);
      requestAnimationFrame(tickScan);
    } catch {
      setStatus({
        tone: "error",
        text: "Camera access unavailable. Enter the classroom session code shown on screen instead.",
      });
    }
  }

  function stopCameraScan() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setScanning(false);
  }

  function tickScan() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !streamRef.current) return;

    if (video.srcObject !== streamRef.current) {
      video.srcObject = streamRef.current;
      video.play().catch(() => undefined);
    }

    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(img.data, img.width, img.height);
        if (code?.data) {
          try {
            const url = new URL(code.data);
            const tok = url.searchParams.get("token");
            setTokenOrCode(tok || code.data);
          } catch {
            setTokenOrCode(code.data);
          }
          stopCameraScan();
          setStatus({ tone: "success", text: "Classroom QR detected! Submit your activity below." });
          return;
        }
      }
    }
    requestAnimationFrame(tickScan);
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    if (previewMode) {
      setFileUrls((prev) => [...prev, `preview/${file.name}`]);
      setStatus({ tone: "success", text: `Attached ${file.name} (Preview Mode)` });
      setUploading(false);
      return;
    }
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setStatus({ tone: "error", text: data.error || "Upload failed." });
        return;
      }
      setFileUrls((prev) => [...prev, data.path]);
    } finally {
      setUploading(false);
    }
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setStatus(null);

    if (previewMode) {
      setStatus({
        tone: "success",
        text: `Checked into classroom session "${tokenOrCode.toUpperCase()}"! In live mode, Admin review credits +100 XP.`,
      });
      setSubmissionText("");
      setFileUrls([]);
      setSubmitting(false);
      return;
    }

    try {
      const res = await fetch("/api/qr/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tokenOrCode,
          submissionText,
          fileUrls,
          isGroupSubmission: isGroup,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({ tone: "error", text: data.error || "Could not join QR session." });
        return;
      }
      setStatus({
        tone: "success",
        text: `${data.sessionTitle}: ${data.message}`,
      });
      setSubmissionText("");
      setFileUrls([]);
    } catch {
      setStatus({ tone: "error", text: "Network error joining QR session." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {status && <AlertBanner tone={status.tone} message={status.text} />}

      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold">Scan or Enter Classroom QR Code</h2>
            <p className="text-xs text-zinc-500">
              Time-limited tokens link your physical classroom activity directly to your XP progression.
            </p>
          </div>
          {!scanning ? (
            <Button type="button" variant="outline" onClick={startCameraScan}>
              <Camera className="h-4 w-4" /> Scan with Camera
            </Button>
          ) : (
            <Button type="button" variant="danger" onClick={stopCameraScan}>
              Stop Camera
            </Button>
          )}
        </div>

        {scanning && (
          <div className="mt-4 overflow-hidden rounded-2xl border border-zinc-300 bg-black">
            <video ref={videoRef} playsInline className="mx-auto max-h-72 w-full object-cover" />
            <canvas ref={canvasRef} className="hidden" />
          </div>
        )}

        <form onSubmit={handleJoin} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase text-zinc-500">
              Session Code (e.g. VL-STUDIO) or Scanned QR Token
            </label>
            <input
              type="text"
              required
              value={tokenOrCode}
              onChange={(e) => setTokenOrCode(e.target.value)}
              placeholder="VL-XXXXXX"
              className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3.5 py-2.5 font-mono text-sm"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase text-zinc-500">
              Physical Activity Notes / Reflection (Optional)
            </label>
            <textarea
              rows={3}
              value={submissionText}
              onChange={(e) => setSubmissionText(e.target.value)}
              placeholder="Describe what your team or you built in class today..."
              className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-3 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={isGroup}
                onChange={(e) => setIsGroup(e.target.checked)}
                className="h-4 w-4 accent-[#F47A42]"
              />
              Group classroom activity submission
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-xs font-semibold">
              <Upload className="h-3.5 w-3.5" /> {uploading ? "Uploading..." : `Attach Photo/Video (${fileUrls.length})`}
              <input
                type="file"
                className="hidden"
                accept="image/*,video/mp4,video/webm"
                onChange={handleFileUpload}
                disabled={uploading}
              />
            </label>
          </div>

          <Button type="submit" loading={submitting} size="lg" variant="xp" className="w-full sm:w-auto">
            <QrCode className="h-4 w-4" /> Join Classroom Session
          </Button>
        </form>
      </Card>

      <div className="flex items-center gap-2 text-xs text-zinc-500">
        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
        Offline classroom check-ins are verified by Admin and share the exact same XP &amp;
        leaderboard progression as online activities.
      </div>
    </div>
  );
}

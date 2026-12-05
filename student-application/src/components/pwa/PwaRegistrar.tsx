"use client";

import { useEffect } from "react";

export function PwaRegistrar() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_STATIC_DEMO === "1") return;
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Service worker registration skipped if blocked
      });
    }
  }, []);

  return null;
}

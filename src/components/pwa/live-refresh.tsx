"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

const MIN_GAP_MS = 3000;

/**
 * Keeps the screen in sync with changes made outside it: a notification
 * button (the service worker sends "tasks-changed"), or coming back to the
 * app after it sat in the background, which Android resumes without reloading.
 */
export function LiveRefresh() {
  const router = useRouter();
  const last = useRef(0);

  useEffect(() => {
    const refresh = () => {
      const now = Date.now();
      if (now - last.current < MIN_GAP_MS) return;
      last.current = now;
      router.refresh();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === "tasks-changed") {
        last.current = 0; // always apply a change we were told about
        refresh();
      }
    };

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onVisible);
    navigator.serviceWorker?.addEventListener("message", onMessage);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onVisible);
      navigator.serviceWorker?.removeEventListener("message", onMessage);
    };
  }, [router]);

  return null;
}

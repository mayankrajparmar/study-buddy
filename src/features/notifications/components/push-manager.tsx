"use client";

import { BellOff, BellRing, LoaderCircle, Send } from "lucide-react";
import { useCallback, useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { sendTestNotificationAction } from "@/features/settings/actions";

type PushState = "checking" | "unsupported" | "needs-install" | "denied" | "off" | "on";

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

/** The public key, forgiving spaces or quotes pasted into the host's settings. */
function vapidPublicKey(): string {
  return (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "").trim().replace(/^["']|["']$/g, "");
}

function isIosBrowserTab() {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = window.matchMedia("(display-mode: standalone)").matches;
  return ios && !standalone;
}

async function saveOnServer(subscription: PushSubscription) {
  const response = await fetch("/api/push/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(subscription.toJSON()),
  });
  if (!response.ok) throw new Error("Could not save the subscription");
}

/** Turn push notifications on or off for this device, and send a test. */
export function PushManager({ onEnabled }: { onEnabled?: () => void }) {
  const [state, setState] = useState<PushState>("checking");
  const [busy, setBusy] = useState(false);
  const [testing, startTest] = useTransition();

  const check = useCallback(async () => {
    if (
      !("serviceWorker" in navigator) ||
      !("PushManager" in window) ||
      !("Notification" in window)
    ) {
      setState(isIosBrowserTab() ? "needs-install" : "unsupported");
      return;
    }
    if (Notification.permission === "denied") {
      setState("denied");
      return;
    }
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    if (subscription) {
      // Re-save in case the server lost it (e.g. a fresh database).
      await saveOnServer(subscription).catch(() => undefined);
      setState("on");
    } else {
      setState("off");
    }
  }, []);

  useEffect(() => {
    // Reading browser APIs has to wait until we're on the client.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void check();
  }, [check]);

  async function enable() {
    setBusy(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "off");
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey()),
      });
      await saveOnServer(subscription);
      setState("on");
      toast.success("Notifications are on for this device");
      onEnabled?.();
    } catch (error) {
      console.error(error);
      toast.error("Couldn't turn on notifications. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        });
        await subscription.unsubscribe();
      }
      setState("off");
      toast.success("Notifications are off for this device");
    } finally {
      setBusy(false);
    }
  }

  if (state === "checking") {
    return <p className="text-fg-muted text-sm">Checking this device…</p>;
  }
  if (state === "unsupported") {
    return (
      <p className="border-line bg-info-subtle rounded-md border p-3 text-sm">
        This browser can&apos;t receive push notifications. Use Chrome on Android, or Chrome, Edge
        or Firefox on a computer.
      </p>
    );
  }
  if (state === "needs-install") {
    return (
      <p className="border-line bg-info-subtle rounded-md border p-3 text-sm">
        On iPhone, first add Study Buddy to your Home Screen (Share → Add to Home Screen), then open
        it from there to turn on notifications.
      </p>
    );
  }
  if (state === "denied") {
    return (
      <p className="border-danger bg-danger-subtle rounded-md border p-3 text-sm">
        Notifications are blocked for this site. Allow them in your browser&apos;s site settings,
        then reload.
      </p>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {state === "on" ? (
        <>
          <Button
            variant="secondary"
            disabled={testing}
            onClick={() =>
              startTest(async () => {
                const result = await sendTestNotificationAction();
                if (result.ok) toast.success(result.message ?? "Test sent");
                else toast.error(result.error);
              })
            }
          >
            {testing ? <LoaderCircle className="animate-spin" aria-hidden /> : <Send aria-hidden />}
            Send a test
          </Button>
          <Button variant="ghost" disabled={busy} onClick={disable}>
            <BellOff aria-hidden /> Turn off on this device
          </Button>
        </>
      ) : (
        <Button disabled={busy} onClick={enable}>
          {busy ? <LoaderCircle className="animate-spin" aria-hidden /> : <BellRing aria-hidden />}
          Turn on notifications
        </Button>
      )}
    </div>
  );
}

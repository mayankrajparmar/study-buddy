import { WifiOff } from "lucide-react";

export const metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <WifiOff className="text-fg-muted size-10" aria-hidden />
      <h1 className="font-display text-[30px] leading-[38px] font-extrabold">
        You&apos;re offline
      </h1>
      <p className="text-fg-muted">
        Study Buddy needs a connection to load your plan. Your reminders will still arrive once
        you&apos;re back online.
      </p>
      <a
        href="/today"
        className="bg-amber font-display text-on-amber inline-flex h-11 items-center rounded-md px-4 text-sm font-semibold"
      >
        Try again
      </a>
    </main>
  );
}

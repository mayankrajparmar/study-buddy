import { Suspense } from "react";
import { BottomNav, BottomNavBar } from "@/components/layout/bottom-nav";
import { LiveRefresh } from "@/components/pwa/live-refresh";

/** App shell: content column plus the bottom tab bar. Static, so it loads instantly. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <main className="mx-auto max-w-lg px-4 pt-6 pb-28">{children}</main>
      {/* Pages with an id in the URL (e.g. /focus/…) only know it at request time. */}
      <Suspense fallback={<BottomNavBar active={null} />}>
        <BottomNav />
      </Suspense>
      <LiveRefresh />
    </div>
  );
}

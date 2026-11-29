"use client";

import { RotateCcw } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/** Shown when a page's data fails to load, instead of an endless loading screen. */
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="border-danger bg-danger-subtle flex flex-col items-start gap-4 rounded-lg border p-6">
      <h1 className="font-display text-[22px] leading-[30px] font-bold">
        This page couldn&apos;t load
      </h1>
      <p className="text-fg">
        Study Buddy couldn&apos;t reach its server or database just now. Try again in a moment.
      </p>
      <p className="text-fg-muted text-sm">
        If you run this deployment and it keeps happening, check your host&apos;s logs. It&apos;s
        usually the database connection (<code className="font-mono">DATABASE_URL</code>) or another
        environment variable.
      </p>
      <Button onClick={() => retry()}>
        <RotateCcw aria-hidden /> Try again
      </Button>
    </div>
  );
}

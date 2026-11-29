"use client";

import { InstallButton } from "@/components/pwa/install-button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { PushManager } from "@/features/notifications/components/push-manager";
import type { Settings } from "../types";
import { SettingsForm } from "./settings-form";

/** First-run setup: notifications first, then persona and reminder defaults. */
export function SetupFlow({ settings, timeZones }: { settings: Settings; timeZones: string[] }) {
  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-3">
        <p className="font-display text-accent-text text-xs font-semibold tracking-[0.04em] uppercase">
          Step 1
        </p>
        <CardTitle>Turn on notifications</CardTitle>
        <CardDescription>
          This is how Study Buddy nags you. Allow notifications, then send a test to see who&apos;s
          talking.
        </CardDescription>
        <PushManager />
        <InstallButton />
      </Card>

      <Card className="flex flex-col gap-3">
        <p className="font-display text-accent-text text-xs font-semibold tracking-[0.04em] uppercase">
          Step 2
        </p>
        <CardTitle>Pick your reminder style</CardTitle>
        <CardDescription>You can change all of this later in Settings.</CardDescription>
        <SettingsForm
          settings={settings}
          timeZones={timeZones}
          submitLabel="Start planning"
          completeOnboarding
          // A full load, so no cached copy of /today (which redirected here) is reused.
          onSaved={() => window.location.replace("/today")}
        />
      </Card>
    </div>
  );
}

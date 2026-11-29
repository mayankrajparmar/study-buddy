import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/layout/page-header";
import { InstallButton } from "@/components/pwa/install-button";
import { ThemePicker } from "@/components/theme/theme-picker";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { requireUser } from "@/features/auth/server/session";
import { PushManager } from "@/features/notifications/components/push-manager";
import { SettingsForm } from "@/features/settings/components/settings-form";
import { getSettings } from "@/features/settings/server/queries";
import { listTimeZones } from "@/lib/time";

export const metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SettingsContent />
    </Suspense>
  );
}

async function SettingsContent() {
  const user = await requireUser();
  const settings = await getSettings(user.id);
  const timeZones = listTimeZones(settings.timezone);

  return (
    <>
      <PageHeader title="Settings" subtitle={user.email} />
      <div className="flex flex-col gap-4">
        <Card className="flex flex-col gap-3">
          <CardTitle>Notifications</CardTitle>
          <CardDescription>
            Reminders arrive even when the app is closed. Turn them on for each device.
          </CardDescription>
          <PushManager />
          <InstallButton />
        </Card>

        <Card>
          <CardTitle className="mb-4">Reminders and persona</CardTitle>
          <SettingsForm settings={settings} timeZones={timeZones} />
        </Card>

        <Card className="flex flex-col gap-3">
          <CardTitle>Appearance</CardTitle>
          <ThemePicker />
        </Card>

        <div className="flex justify-center">
          <LogoutButton />
        </div>
      </div>
    </>
  );
}

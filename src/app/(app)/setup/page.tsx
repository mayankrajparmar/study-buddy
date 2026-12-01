import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/layout/page-header";
import { requireUser } from "@/features/auth/server/session";
import { SetupFlow } from "@/features/settings/components/setup-flow";
import { getSettings } from "@/features/settings/server/queries";
import { listTimeZones } from "@/lib/time";
import { firstName } from "@/features/auth/names";

export const metadata = { title: "Set up" };

export default function SetupPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Setup />
    </Suspense>
  );
}

async function Setup() {
  const user = await requireUser();
  const settings = await getSettings(user.id);
  const name = firstName(user.name);
  return (
    <>
      <PageHeader
        title={`Welcome, ${name}`}
        subtitle="Two quick steps and your study buddy is ready."
      />
      <SetupFlow settings={settings} timeZones={listTimeZones(settings.timezone)} />
    </>
  );
}

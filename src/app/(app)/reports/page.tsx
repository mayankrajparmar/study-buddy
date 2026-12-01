import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/components/layout/page-header";
import { CardDescription } from "@/components/ui/card";
import { requireUser } from "@/features/auth/server/session";
import { mondayOf } from "@/features/progress/stats";
import { ReportCard } from "@/features/reports/components/report-card";
import { listReports, weekStats } from "@/features/reports/server/service";
import { getSettings } from "@/features/settings/server/queries";
import { todayIn } from "@/lib/time";

export const metadata = { title: "Report cards" };

export default function ReportsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Reports />
    </Suspense>
  );
}

async function Reports() {
  const user = await requireUser();
  const settings = await getSettings(user.id);
  const today = todayIn(settings.timezone);
  const [reports, live] = await Promise.all([
    listReports(user.id),
    weekStats(user.id, settings.timezone, today, new Date()),
  ]);
  // Once this week's card is written (Sunday evening), show that instead of the live numbers.
  const thisWeekWritten = reports[0]?.weekStart === mondayOf(today);

  return (
    <>
      <PageHeader
        title="Report cards"
        subtitle={
          settings.weeklyReport
            ? "A new one every Sunday evening."
            : "Weekly report cards are off. Turn them on in Settings."
        }
      />
      <div className="flex flex-col gap-4">
        {!thisWeekWritten ? <ReportCard report={live} title="This week so far" /> : null}
        {reports.map((report) => (
          <ReportCard key={report.id} report={report} />
        ))}
        {reports.length === 0 ? (
          <CardDescription className="text-center">
            Your first report card arrives on Sunday.
          </CardDescription>
        ) : null}
      </div>
    </>
  );
}

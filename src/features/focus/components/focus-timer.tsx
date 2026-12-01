"use client";

import { Coffee, PartyPopper, Play, Square } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Segmented } from "@/components/ui/segmented";
import { AddToRevisionButton } from "@/features/revision/components/add-to-revision-button";
import { useNow } from "@/lib/hooks/use-now";
import { startFocusAction, stopFocusAction } from "../actions";
import { focusPhase, formatCountdown, plannedEnd } from "../timer";

export type FocusTimerProps = {
  task: {
    id: string;
    title: string;
    subject: string | null;
    durationMinutes: number;
    status: string;
  };
  focusedMinutes: number;
  latest: {
    id: string;
    startedAt: string;
    endedAt: string | null;
    plannedMinutes: number;
    breakMinutes: number;
  } | null;
  inRevision: boolean;
};

const PRESETS = {
  short: { work: 25, rest: 5, label: "25 + 5" },
  long: { work: 50, rest: 10, label: "50 + 10" },
} as const;
type Preset = keyof typeof PRESETS;

/** A short beep and buzz when a block or break ends, if the browser allows it. */
function signal() {
  try {
    navigator.vibrate?.([200, 100, 200]);
    const audio = new AudioContext();
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    tone.frequency.value = 880;
    gain.gain.setValueAtTime(0.15, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.6);
    tone.connect(gain).connect(audio.destination);
    tone.start();
    tone.stop(audio.currentTime + 0.6);
  } catch {
    // No sound or vibration available: the screen still changes.
  }
}

function setTabTitle(title: string) {
  document.title = title;
}

/** Keep the screen on while a block runs, where supported. */
function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    navigator.wakeLock
      .request("screen")
      .then((l) => (lock = l))
      .catch(() => {});
    return () => {
      lock?.release().catch(() => {});
    };
  }, [active]);
}

export function FocusTimer({ task, focusedMinutes, latest, inRevision }: FocusTimerProps) {
  const now = useNow();
  const [preset, setPreset] = useState<Preset>("short");
  const [pending, startTransition] = useTransition();
  const closing = useRef<string | null>(null);

  const session = useMemo(
    () =>
      latest
        ? {
            ...latest,
            startedAt: new Date(latest.startedAt),
            endedAt: latest.endedAt ? new Date(latest.endedAt) : null,
          }
        : null,
    [latest],
  );
  const phase = focusPhase(session, now);
  const done = task.status === "done";
  const running = phase.phase === "work" && session?.endedAt === null;
  const runningMinutes =
    running && session ? Math.floor((now.getTime() - session.startedAt.getTime()) / 60_000) : 0;
  const totalFocused = focusedMinutes + runningMinutes;

  useWakeLock(phase.phase === "work");

  // A block that ran out while on this screen: close it once.
  const expired =
    session && session.endedAt === null && now.getTime() >= plannedEnd(session).getTime();
  useEffect(() => {
    if (!expired || !session || closing.current === session.id) return;
    closing.current = session.id;
    signal();
    startTransition(async () => {
      const result = await stopFocusAction(session.id);
      if (!result.ok) toast.error(result.error);
      else if (!result.completed)
        toast.success(`Block done. Take ${session.breakMinutes} minutes.`);
    });
  }, [expired, session]);

  // Signal the end of a break once, too.
  const breakEndsAt = phase.phase === "break" ? phase.endsAt.getTime() : null;
  const lastBreak = useRef<number | null>(null);
  useEffect(() => {
    if (breakEndsAt !== null) lastBreak.current = breakEndsAt;
    else if (lastBreak.current !== null && now.getTime() >= lastBreak.current) {
      lastBreak.current = null;
      signal();
    }
  }, [breakEndsAt, now]);

  function start() {
    const { work, rest } = PRESETS[preset];
    startTransition(async () => {
      const result = await startFocusAction({
        taskId: task.id,
        workMinutes: work,
        breakMinutes: rest,
      });
      if (!result.ok) toast.error(result.error);
    });
  }

  function stop() {
    if (!session) return;
    closing.current = session.id;
    startTransition(async () => {
      const result = await stopFocusAction(session.id);
      if (!result.ok) toast.error(result.error);
      else if (result.completed) toast.success("Task done!");
      else toast(`Stopped. ${result.minutes} min focused on this task.`);
    });
  }

  const total =
    phase.phase === "idle"
      ? 1
      : (phase.phase === "work" ? session!.plannedMinutes : session!.breakMinutes) * 60_000;
  const fraction = phase.phase === "idle" ? 0 : 1 - phase.remainingMs / total;
  const taskFraction = Math.min(1, totalFocused / task.durationMinutes);

  // The tab shows the countdown, so it's visible from another tab on desktop.
  const tabTitle =
    phase.phase === "idle"
      ? `${task.title} · Focus`
      : `${formatCountdown(phase.remainingMs)} · ${phase.phase === "work" ? "Focus" : "Break"}`;

  useEffect(() => setTabTitle(tabTitle), [tabTitle]);
  useEffect(() => () => setTabTitle("Study Buddy"), []);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-fg-muted text-sm">{task.subject ?? "Focus"}</p>
        <h2 className="font-display text-2xl font-extrabold">{task.title}</h2>
        <div className="mt-3 flex items-center gap-3">
          <div className="bg-line h-2 flex-1 overflow-hidden rounded-full">
            <div
              className="bg-amber h-full rounded-full transition-[width] duration-500"
              style={{ width: `${taskFraction * 100}%` }}
            />
          </div>
          <span className="text-fg-muted text-sm whitespace-nowrap">
            {totalFocused} of {task.durationMinutes} min
          </span>
        </div>
      </div>

      {done && phase.phase !== "work" ? (
        <Card className="flex flex-col items-center gap-3 text-center">
          <PartyPopper className="text-accent-text size-10" aria-hidden />
          <p className="font-display text-xl font-bold">Task done</p>
          <p className="text-fg-muted text-sm">
            {totalFocused} minutes of focus. Revising it later helps it stick.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <AddToRevisionButton taskId={task.id} added={inRevision} />
            <Button asChild variant="secondary">
              <Link href="/today">Back to Today</Link>
            </Button>
          </div>
        </Card>
      ) : (
        <>
          <Ring fraction={fraction} phase={phase.phase}>
            <span className="text-fg-muted text-sm font-semibold tracking-wide uppercase">
              {phase.phase === "work" ? "Focus" : phase.phase === "break" ? "Break" : "Ready"}
            </span>
            <span
              className="font-display text-[56px] leading-none font-extrabold tabular-nums"
              aria-live="off"
            >
              {phase.phase === "idle"
                ? formatCountdown(
                    Math.min(
                      PRESETS[preset].work,
                      Math.max(task.durationMinutes - totalFocused, 5),
                    ) * 60_000,
                  )
                : formatCountdown(phase.remainingMs)}
            </span>
          </Ring>

          {phase.phase === "work" ? (
            <Button
              variant="secondary"
              size="md"
              className="w-full"
              onClick={stop}
              disabled={pending}
            >
              <Square aria-hidden /> Stop
            </Button>
          ) : (
            <div className="flex flex-col gap-3">
              {phase.phase === "break" ? (
                <p className="text-fg-muted flex items-center justify-center gap-2 text-sm">
                  <Coffee className="size-4" aria-hidden /> Stretch, drink some water, look away
                  from the screen.
                </p>
              ) : (
                <Segmented
                  label="Focus and break length"
                  value={preset}
                  onChange={setPreset}
                  options={(Object.keys(PRESETS) as Preset[]).map((p) => ({
                    value: p,
                    label: `${PRESETS[p].label} min`,
                  }))}
                />
              )}
              <Button size="md" className="w-full" onClick={start} disabled={pending}>
                <Play aria-hidden />
                {phase.phase === "break"
                  ? "Skip break, focus again"
                  : session
                    ? "Start next block"
                    : "Start focus"}
              </Button>
            </div>
          )}
          <p className="text-fg-muted text-center text-xs">
            Reminders for this task pause while you focus. The timer keeps going if you close the
            app, and you&apos;ll get a notification when the block ends.
          </p>
        </>
      )}
    </div>
  );
}

function Ring({
  fraction,
  phase,
  children,
}: {
  fraction: number;
  phase: "work" | "break" | "idle";
  children: React.ReactNode;
}) {
  const r = 120;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative mx-auto aspect-square w-full max-w-72">
      <svg viewBox="0 0 260 260" className="size-full -rotate-90" aria-hidden>
        <circle cx="130" cy="130" r={r} fill="none" strokeWidth="10" className="stroke-line" />
        <circle
          cx="130"
          cy="130"
          r={r}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - fraction)}
          className={phase === "break" ? "stroke-success" : "stroke-amber"}
          style={{ transition: "stroke-dashoffset 1s linear" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
        {children}
      </div>
    </div>
  );
}

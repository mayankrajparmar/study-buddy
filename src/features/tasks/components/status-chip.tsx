import { BellRing, Check, CircleDashed, Clock, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { STATUS_LABELS, type TaskStatus } from "../types";

const STYLES: Record<TaskStatus, { className: string; icon: typeof Check }> = {
  upcoming: { className: "border-line-strong text-fg-muted", icon: Clock },
  reminding: { className: "border-amber bg-amber-subtle text-fg", icon: BellRing },
  // Status colours always come with a word and an icon, never colour alone.
  done: { className: "border-success bg-success-subtle text-fg", icon: Check },
  skipped: { className: "border-line-strong text-fg-muted", icon: CircleDashed },
  missed: { className: "border-danger bg-danger-subtle text-fg", icon: X },
};

export function StatusChip({ status, className }: { status: TaskStatus; className?: string }) {
  const { className: tone, icon: Icon } = STYLES[status];
  const iconColour =
    status === "done"
      ? "text-success"
      : status === "missed"
        ? "text-danger"
        : status === "reminding"
          ? "text-accent-text"
          : "";
  return (
    <span
      className={cn(
        "font-display inline-flex h-6 items-center gap-1 rounded-sm border px-2 text-xs font-semibold",
        tone,
        className,
      )}
    >
      <Icon className={cn("size-3.5", iconColour)} aria-hidden />
      {STATUS_LABELS[status]}
    </span>
  );
}

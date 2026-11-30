"use client";

import { LoaderCircle } from "lucide-react";
import { type ReactNode, useState, useTransition } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export type ConfirmOption = {
  label: string;
  /** Resolve to true to close the box, false to keep it open (e.g. after an error). */
  onConfirm: () => Promise<boolean>;
};

/**
 * A destructive action that asks first, inline: the trigger turns into a small
 * box with the question and one or more confirm buttons, plus Cancel.
 */
export function InlineConfirm({
  message,
  detail,
  options,
  trigger,
  className,
}: {
  message: string;
  detail?: string;
  options: ConfirmOption[];
  trigger: (open: () => void) => ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [running, setRunning] = useState<number | null>(null);

  if (!open) return trigger(() => setOpen(true));

  return (
    <div
      role="alertdialog"
      aria-label={message}
      className={cn(
        "border-danger bg-danger-subtle flex w-full flex-col gap-2 rounded-md border p-3",
        className,
      )}
    >
      <p className="text-sm font-semibold">{message}</p>
      {detail ? <p className="text-fg-muted text-sm">{detail}</p> : null}
      <div className="flex flex-wrap gap-2">
        {options.map((option, i) => (
          <Button
            key={option.label}
            type="button"
            variant="danger"
            size="sm"
            disabled={pending}
            onClick={() => {
              setRunning(i);
              startTransition(async () => {
                if (await option.onConfirm()) setOpen(false);
                setRunning(null);
              });
            }}
          >
            {pending && running === i ? (
              <LoaderCircle className="animate-spin" aria-hidden />
            ) : null}
            {option.label}
          </Button>
        ))}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={pending}
          onClick={() => setOpen(false)}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}

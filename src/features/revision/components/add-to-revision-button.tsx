"use client";

import { BookOpenCheck, Check } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { addTaskToRevisionAction } from "../actions";

/** "Revise later": schedule a finished task's topic for review after 1, 3, 7 and 14 days. */
export function AddToRevisionButton({
  taskId,
  added: initiallyAdded,
  size = "md",
}: {
  taskId: string;
  added: boolean;
  size?: "md" | "sm";
}) {
  const [added, setAdded] = useState(initiallyAdded);
  const [pending, startTransition] = useTransition();

  if (added) {
    return (
      <span className="text-fg-muted inline-flex items-center gap-1 text-sm">
        <Check className="size-4" aria-hidden /> In revision
      </span>
    );
  }
  return (
    <Button
      size={size}
      variant="secondary"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await addTaskToRevisionAction(taskId);
          if (result.ok) {
            setAdded(true);
            toast.success(result.message ?? "Added to revision");
          } else toast.error(result.error);
        })
      }
    >
      <BookOpenCheck aria-hidden /> Revise later
    </Button>
  );
}

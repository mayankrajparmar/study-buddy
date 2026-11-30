"use client";

import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { InlineConfirm } from "@/components/ui/inline-confirm";
import { deleteTasksOnDateAction } from "../actions";

/** Clear a whole day, e.g. after testing. Repeating tasks keep repeating on other days. */
export function DeleteDayButton({
  date,
  count,
  label,
}: {
  date: string;
  count: number;
  label: string;
}) {
  return (
    <InlineConfirm
      className="mt-6"
      message={`Delete all ${count} task${count === 1 ? "" : "s"} on ${label}?`}
      detail="They're removed from your plan and history. Repeating tasks still repeat on other days."
      options={[
        {
          label: "Delete all",
          onConfirm: async () => {
            const result = await deleteTasksOnDateAction(date);
            if (result.ok) toast.success(result.message ?? "Deleted");
            else toast.error(result.error);
            return result.ok;
          },
        },
      ]}
      trigger={(open) => (
        <div className="mt-6 flex justify-center">
          <Button variant="ghost" size="sm" className="text-danger" onClick={open}>
            <Trash2 aria-hidden /> Delete all tasks on this day
          </Button>
        </div>
      )}
    />
  );
}

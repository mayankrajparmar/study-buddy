"use client";

import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { InlineConfirm } from "@/components/ui/inline-confirm";
import { clearNotificationsAction } from "../actions";

export function ClearAlertsButton({ count }: { count: number }) {
  return (
    <InlineConfirm
      className="mb-4"
      message={`Clear all ${count} alerts?`}
      detail="This only clears the history here. Your tasks and their reminders aren't affected."
      options={[
        {
          label: "Clear history",
          onConfirm: async () => {
            const result = await clearNotificationsAction();
            toast.success(result.message);
            return true;
          },
        },
      ]}
      trigger={(open) => (
        <div className="mb-4 flex justify-end">
          <Button size="sm" variant="ghost" className="text-danger" onClick={open}>
            <Trash2 aria-hidden /> Clear history
          </Button>
        </div>
      )}
    />
  );
}

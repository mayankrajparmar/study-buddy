"use client";

import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { InlineConfirm } from "@/components/ui/inline-confirm";
import { deleteAllActivityAction } from "../actions";

/** Wipe tasks, repeating tasks, goals and alerts, e.g. after trying the app out. */
export function StartFresh() {
  return (
    <InlineConfirm
      message="Delete everything and start fresh?"
      detail="All tasks (past and planned), repeating tasks, goals, focus time, revision topics, report cards, streaks and alerts are deleted for good. Your account, settings, subjects and devices stay."
      options={[
        {
          label: "Yes, delete everything",
          onConfirm: async () => {
            const result = await deleteAllActivityAction();
            if (result.ok) toast.success(result.message ?? "Deleted");
            else toast.error(result.error);
            return result.ok;
          },
        },
      ]}
      trigger={(open) => (
        <Button variant="danger" className="self-start" onClick={open}>
          <Trash2 aria-hidden /> Start fresh
        </Button>
      )}
    />
  );
}

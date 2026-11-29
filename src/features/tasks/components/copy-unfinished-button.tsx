"use client";

import { CopyPlus, LoaderCircle } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { copyUnfinishedToTomorrowAction } from "../actions";

export function CopyUnfinishedButton() {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="secondary"
      size="sm"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await copyUnfinishedToTomorrowAction();
          if (result.ok) toast.success(result.message ?? "Copied");
          else toast.error(result.error);
        })
      }
    >
      {pending ? <LoaderCircle className="animate-spin" aria-hidden /> : <CopyPlus aria-hidden />}
      Copy unfinished from today
    </Button>
  );
}

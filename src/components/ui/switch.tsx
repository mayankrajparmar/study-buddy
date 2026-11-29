"use client";

import { Switch as SwitchPrimitive } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Switch({ className, ...props }: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      className={cn(
        "border-line-strong bg-surface-raised data-[state=checked]:border-amber data-[state=checked]:bg-amber relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-150",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="bg-fg-muted data-[state=checked]:bg-on-amber block size-5 translate-x-1 rounded-full transition-transform duration-150 data-[state=checked]:translate-x-6" />
    </SwitchPrimitive.Root>
  );
}

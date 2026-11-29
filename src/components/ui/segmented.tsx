"use client";

import { RadioGroup } from "radix-ui";
import { cn } from "@/lib/utils";

/** A row of mutually exclusive options (e.g. English / Hinglish / Mix). */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
  label: string;
  className?: string;
}) {
  return (
    <RadioGroup.Root
      value={value}
      onValueChange={(v) => onChange(v as T)}
      aria-label={label}
      className={cn(
        "border-line-strong bg-surface-raised flex gap-1 rounded-md border p-1",
        className,
      )}
    >
      {options.map((option) => (
        <RadioGroup.Item
          key={option.value}
          value={option.value}
          className="font-display text-fg-muted data-[state=checked]:bg-amber data-[state=checked]:text-on-amber h-9 flex-1 cursor-pointer rounded-sm px-2 text-sm font-semibold transition-colors duration-150"
        >
          {option.label}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}

import type { ReactNode } from "react";

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="mb-6 flex items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-[30px] leading-[38px] font-extrabold tracking-[-0.01em]">
          {title}
        </h1>
        {subtitle ? <p className="text-fg-muted mt-1 text-sm leading-[22px]">{subtitle}</p> : null}
      </div>
      {action}
    </header>
  );
}

/** Skeleton shown while a page's user-specific content streams in. */
export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="animate-pulse space-y-3">
      <div className="bg-surface h-9 w-40 rounded-md" />
      <div className="bg-surface h-4 w-56 rounded-md" />
      <div className="bg-surface mt-6 h-20 rounded-lg" />
      <div className="bg-surface h-20 rounded-lg" />
      <div className="bg-surface h-20 rounded-lg" />
    </div>
  );
}

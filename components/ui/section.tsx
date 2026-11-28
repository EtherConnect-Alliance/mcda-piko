import type { ReactNode } from "react";

import { cx } from "@/utils/cx";

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("flex flex-wrap items-end justify-between gap-4", className)}>
      <div className="max-w-2xl">
        {eyebrow ? (
          <p className="text-caption-1-semibold uppercase tracking-wide text-accent-500">
            {eyebrow}
          </p>
        ) : null}
        <h2 className="mt-2 text-title-1-semibold text-text-primary">{title}</h2>
        {description ? (
          <p className="mt-2 text-body-regular leading-relaxed text-text-secondary">{description}</p>
        ) : null}
      </div>
      {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  meta,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  meta?: ReactNode;
}) {
  return (
    <div className="border-b border-separator-border bg-background-secondary-default">
      <div className="mx-auto max-w-7xl px-6 py-10 sm:py-12">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-3xl">
            {eyebrow ? (
              <p className="text-caption-1-semibold uppercase tracking-wide text-accent-500">
                {eyebrow}
              </p>
            ) : null}
            <h1 className="mt-2 text-display-4-semibold text-text-primary sm:text-title-1-semibold">
              {title}
            </h1>
            {description ? (
              <p className="mt-3 text-body-regular leading-relaxed text-text-secondary">
                {description}
              </p>
            ) : null}
            {meta ? <div className="mt-4 flex flex-wrap items-center gap-2">{meta}</div> : null}
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      </div>
    </div>
  );
}

import type { ReactNode } from "react";
import { RiInboxLine } from "@remixicon/react";

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border-button-default bg-background-primary-default px-6 py-14 text-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-background-secondary-default text-foreground-icon-tertiary">
        {icon ?? <RiInboxLine className="size-6" aria-hidden />}
      </span>
      <p className="mt-4 text-title-3-semibold text-text-primary">{title}</p>
      {description ? (
        <p className="mt-2 max-w-md text-body-2-regular leading-relaxed text-text-secondary">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

import type { ReactNode } from "react";

export function AuthCard({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="rounded-3xl border border-border-button-default bg-background-primary-default p-6 shadow-card sm:p-8">
      <h1 className="text-title-2-semibold text-text-primary">{title}</h1>
      {description ? (
        <p className="mt-2 text-body-2-regular leading-relaxed text-text-secondary">{description}</p>
      ) : null}
      <div className="mt-6">{children}</div>
      {footer ? <div className="mt-6 border-t border-separator-border pt-4 text-caption-1-regular text-text-tertiary">{footer}</div> : null}
    </div>
  );
}

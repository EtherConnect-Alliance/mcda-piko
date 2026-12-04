import type { ReactNode } from "react";
import Link from "next/link";

import { LogoMark } from "@/components/brand/logo";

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
    <div className="rounded-3xl border border-border-button-default bg-background-full/90 p-6 shadow-xl backdrop-blur-md sm:p-8">
      <div className="mb-6 flex flex-col items-center text-center">
        <Link
          href="/"
          aria-label="MCDA 首页"
          className="mb-5 inline-flex rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
        >
          <LogoMark className="h-8 w-auto" />
        </Link>
        <h1 className="text-title-2-semibold text-text-primary">{title}</h1>
        {description ? (
          <p className="mt-2 text-body-2-regular leading-relaxed text-text-secondary">{description}</p>
        ) : null}
      </div>
      {children}
      {footer ? (
        <div className="mt-6 border-t border-separator-border pt-4 text-center text-caption-1-regular text-text-tertiary">
          {footer}
        </div>
      ) : null}
    </div>
  );
}

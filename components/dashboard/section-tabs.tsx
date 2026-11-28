import Link from "next/link";

import { cx } from "@/utils/cx";

export interface SectionTab {
  href: string;
  label: string;
  active: boolean;
  count?: number;
}

/** Shared server-rendered tab navigation for dashboard sections. */
export function SectionTabs({
  tabs,
  ariaLabel,
}: {
  tabs: SectionTab[];
  ariaLabel: string;
}) {
  return (
    <nav
      aria-label={ariaLabel}
      className="mb-5 flex flex-wrap items-center gap-1 border-b border-separator-border pb-2"
    >
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={tab.active ? "page" : undefined}
          className={cx(
            "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-body-2-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-border-focus-ring",
            tab.active
              ? "bg-accent-50 text-accent-700"
              : "text-text-secondary hover:bg-background-secondary-default hover:text-text-primary",
          )}
        >
          {tab.label}
          {typeof tab.count === "number" && tab.count > 0 ? (
            <span className="rounded-full bg-background-secondary-default px-1.5 text-caption-2-semibold text-text-tertiary">
              {tab.count}
            </span>
          ) : null}
        </Link>
      ))}
    </nav>
  );
}

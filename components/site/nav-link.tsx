"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cx } from "@/utils/cx";

export function NavLink({
  href,
  label,
  className,
  onClick,
}: {
  href: string;
  label: string;
  className?: string;
  onClick?: () => void;
}) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cx(
        "relative inline-flex h-9 items-center rounded-md px-2 text-body-medium transition-colors",
        "outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
        active
          ? "text-text-primary"
          : "text-text-secondary hover:text-text-primary",
        className,
      )}
    >
      {label}
    </Link>
  );
}

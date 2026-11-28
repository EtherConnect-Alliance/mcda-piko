import Link from "next/link";
import Image from "next/image";

import { cx } from "@/utils/cx";

export interface LogoProps {
  className?: string;
  /** Hide the wordmark for compact spaces. */
  markOnly?: boolean;
  href?: string;
}

export function LogoMark({
  className,
  variant = "theme",
}: {
  className?: string;
  variant?: "theme" | "white";
}) {
  const imageClassName = cx("h-8 w-auto shrink-0", className);

  if (variant === "white") {
    return (
      <Image
        src="/mcda-icon/mcda-icon-w.svg"
        alt=""
        width={280}
        height={171}
        className={imageClassName}
      />
    );
  }

  return (
    <>
      <Image
        src="/mcda-icon/mcda-icon-blue.svg"
        alt=""
        width={280}
        height={171}
        className={cx(imageClassName, "dark:hidden")}
      />
      <Image
        src="/mcda-icon/mcda-icon-w.svg"
        alt=""
        width={280}
        height={171}
        className={cx(imageClassName, "hidden dark:block")}
      />
    </>
  );
}

export function Logo({ className, markOnly = false, href = "/" }: LogoProps) {
  return (
    <Link
      href={href}
      className={cx(
        "inline-flex items-center gap-2.5 outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
        className,
      )}
      aria-label="MCDA 首页"
    >
      <LogoMark />
      {!markOnly ? (
        <span className="flex flex-col">
          <span className="text-title-3-semibold leading-none tracking-tight text-text-primary">
            MCDA
          </span>
          <span className="mt-1 hidden text-caption-2-regular leading-none text-text-tertiary sm:block">
            Minecraft中国开发者联盟
          </span>
        </span>
      ) : null}
    </Link>
  );
}

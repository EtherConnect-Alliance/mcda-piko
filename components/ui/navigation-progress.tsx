"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

import { cx } from "@/utils/cx";

function ProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const locationKey = `${pathname}?${searchParams.toString()}`;
  const [active, setActive] = useState(false);
  const [progress, setProgress] = useState(0);
  const previousLocationRef = useRef(locationKey);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (previousLocationRef.current === locationKey) return;
    previousLocationRef.current = locationKey;
    if (!active) return;
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    intervalRef.current = null;
    timeoutRef.current = null;
    const finishTimer = setTimeout(() => setProgress(100), 0);
    const hideTimer = setTimeout(() => {
      setActive(false);
      setProgress(0);
    }, 180);
    return () => {
      clearTimeout(finishTimer);
      clearTimeout(hideTimer);
    };
  }, [active, locationKey]);

  useEffect(() => {
    const stop = () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      intervalRef.current = null;
      timeoutRef.current = null;
    };

    const start = () => {
      stop();
      setActive(true);
      setProgress(18);
      intervalRef.current = setInterval(() => {
        setProgress((current) => Math.min(92, current + 8));
      }, 160);
      timeoutRef.current = setTimeout(() => {
        stop();
        setActive(false);
        setProgress(0);
      }, 12000);
    };

    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      if (!(event.target instanceof Element)) return;
      const anchor = event.target.closest<HTMLAnchorElement>("a[href]");
      if (!anchor || anchor.target || anchor.hasAttribute("download")) return;

      const destination = new URL(anchor.href, window.location.href);
      if (
        destination.origin !== window.location.origin ||
        (destination.pathname === window.location.pathname &&
          destination.search === window.location.search)
      ) {
        return;
      }
      start();
    };

    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      stop();
    };
  }, []);

  return (
    <div
      aria-hidden
      className={cx(
        "pointer-events-none fixed inset-x-0 top-0 z-200 h-0.5 transition-opacity duration-150 motion-reduce:transition-none",
        active ? "opacity-100" : "opacity-0",
      )}
    >
      <div
        className="h-full bg-accent-500 transition-[width] duration-150 ease-out motion-reduce:transition-none"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

export function NavigationProgress() {
  return (
    <Suspense fallback={null}>
      <ProgressBar />
    </Suspense>
  );
}

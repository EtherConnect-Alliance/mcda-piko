"use client";

import { useEffect, useRef, useState } from "react";
import { RiFileTextLine } from "@remixicon/react";

import { Button } from "@/components/base/buttons/button";
import { Markdown } from "@/components/markdown/markdown";
import { cx } from "@/utils/cx";

const COLLAPSED_HEIGHT = 320;

export function ProjectReadme({ content }: { content: string }) {
  const [expanded, setExpanded] = useState(false);
  const [hasOverflow, setHasOverflow] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (expanded) return;
    const element = contentRef.current;
    if (!element) return;

    const measure = () => setHasOverflow(element.scrollHeight > COLLAPSED_HEIGHT);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [content, expanded]);

  return (
    <article className="rounded-3xl border border-border-button-default bg-background-primary-default p-6 sm:p-8">
      <div className="mb-4 flex items-center gap-2 text-caption-1-semibold uppercase tracking-wide text-text-tertiary">
        <RiFileTextLine className="size-4" aria-hidden />
        README
      </div>
      <div
        className={cx("relative", !expanded && "max-h-80 overflow-hidden")}
      >
        <div ref={contentRef}>
          <Markdown>{content}</Markdown>
        </div>
        {!expanded && hasOverflow ? (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-background-primary-default to-transparent"
          />
        ) : null}
      </div>
      {hasOverflow ? (
        <Button
          type="button"
          variant="ghost"
          size="small"
          className="mt-3"
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? "收起" : "显示全部"}
        </Button>
      ) : null}
    </article>
  );
}

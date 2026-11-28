"use client";

import { useState } from "react";

import { Button } from "@/components/base/buttons/button";
import { Textarea } from "@/components/base/textarea/textarea";
import { Markdown } from "@/components/markdown/markdown";

export function MarkdownEditor({
  name,
  label,
  defaultValue,
  rows = 14,
  maxLength = 100000,
  hint,
}: {
  name: string;
  label: string;
  defaultValue?: string;
  rows?: number;
  maxLength?: number;
  hint?: string;
}) {
  const [value, setValue] = useState(defaultValue ?? "");
  const [preview, setPreview] = useState(false);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <p className="text-body-2-medium text-text-primary">{label}</p>
        <Button
          type="button"
          variant="ghost"
          size="small"
          onClick={() => setPreview((current) => !current)}
        >
          {preview ? "继续编辑" : "预览"}
        </Button>
      </div>

      <input type="hidden" name={name} value={value} />

      {preview ? (
        <div className="min-h-52 rounded-2xl border border-border-button-default bg-background-primary-default p-4">
          {value.trim() ? (
            <Markdown>{value}</Markdown>
          ) : (
            <p className="text-body-2-regular text-text-tertiary">还没有内容。</p>
          )}
        </div>
      ) : (
        <Textarea
          aria-label={label}
          value={value}
          onChange={setValue}
          rows={rows}
          maxLength={maxLength}
          showCount
          placeholder="支持 Markdown。建议说明项目是什么、解决什么问题、如何安装与使用。"
        />
      )}

      {hint ? <p className="text-caption-2-regular text-text-tertiary">{hint}</p> : null}
    </div>
  );
}

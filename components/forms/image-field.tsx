/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import { RiDeleteBin6Line } from "@remixicon/react";

import { Button } from "@/components/base/buttons/button";
import { FileUpload } from "@/components/base/file-upload/file-upload";
import { MAX_COVER_BYTES, MAX_ICON_BYTES } from "@/lib/constants";

export function ImageField({
  name,
  label,
  kind,
  defaultValue,
  hint,
  errorMessage,
}: {
  name: string;
  label: string;
  kind: "icon" | "cover" | "avatar";
  defaultValue?: string | null;
  hint?: string;
  errorMessage?: string;
}) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  const maxBytes = kind === "cover" ? MAX_COVER_BYTES : MAX_ICON_BYTES;

  async function handleFile(file: File) {
    setUploading(true);
    setError("");
    try {
      const data = new FormData();
      data.set("file", file);
      data.set("kind", kind);
      const response = await fetch("/api/upload", { method: "POST", body: data });
      const body = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        url?: string;
        error?: { message?: string };
      };
      if (!response.ok || !body.ok || !body.url) {
        setError(body.error?.message ?? "上传失败，请稍后再试。");
        return;
      }
      setUrl(body.url);
    } catch {
      setError("上传失败，请检查网络后重试。");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-body-2-medium text-text-primary">{label}</p>
      <input type="hidden" name={name} value={url} />

      {url ? (
        <div className="flex items-center gap-3 rounded-2xl border border-border-button-default bg-background-secondary-default p-3">
          <span className="grid size-14 place-items-center overflow-hidden rounded-xl bg-background-primary-default">
            <img src={url} alt="" className="size-full object-cover" />
          </span>
          <p className="min-w-0 flex-1 truncate text-caption-1-regular text-text-tertiary">{url}</p>
          <Button
            type="button"
            variant="ghost"
            size="small"
            iconOnly
            leadingIcon={RiDeleteBin6Line}
            aria-label="移除图片"
            onClick={() => setUrl("")}
          />
        </div>
      ) : null}

      <FileUpload
        allowedExtensions={["png", "jpg", "jpeg", "webp"]}
        maxBytes={maxBytes}
        onUploadComplete={(file) => {
          void handleFile(file);
        }}
      />

      {uploading ? (
        <p className="text-caption-1-regular text-text-tertiary">正在上传，请稍候…</p>
      ) : null}
      {error ? (
        <p role="alert" className="text-caption-1-regular text-text-error-primary">
          {error}
        </p>
      ) : !url && errorMessage ? (
        <p role="alert" className="text-caption-1-regular text-text-error-primary">
          {errorMessage}
        </p>
      ) : null}
      {hint ? <p className="text-caption-2-regular text-text-tertiary">{hint}</p> : null}
    </div>
  );
}

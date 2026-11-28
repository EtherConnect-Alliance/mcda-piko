"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { RiArrowDownLine, RiArrowUpLine, RiDeleteBin6Line } from "@remixicon/react";

import { Button } from "@/components/base/buttons/button";
import { FileUpload } from "@/components/base/file-upload/file-upload";
import { Input } from "@/components/base/input/input";
import { MAX_COVER_BYTES } from "@/lib/constants";

export function GalleryField({
  name,
  label,
  defaultValue,
  hint,
}: {
  name: string;
  label: string;
  defaultValue?: string[] | null;
  hint?: string;
}) {
  const [images, setImages] = useState(defaultValue ?? []);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState("");

  async function handleFile(file: File) {
    setUploading(true);
    setError("");
    try {
      const data = new FormData();
      data.set("file", file);
      data.set("kind", "gallery");
      const response = await fetch("/api/upload", { method: "POST", body: data });
      const body = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        url?: string;
        error?: { message?: string };
      };
      if (!response.ok || !body.ok || typeof body.url !== "string") {
        setError(body.error?.message ?? "上传失败，请稍后再试。");
        return;
      }
      const uploadedUrl = body.url;
      setImages((current) => (current.length < 10 ? [...current, uploadedUrl] : current));
    } catch {
      setError("上传失败，请检查网络后重试。");
    } finally {
      setUploading(false);
    }
  }

  function moveImage(index: number, offset: -1 | 1) {
    setImages((current) => {
      const target = index + offset;
      if (target < 0 || target >= current.length) return current;
      const currentImage = current[index];
      const targetImage = current[target];
      if (currentImage === undefined || targetImage === undefined) return current;
      const next = [...current];
      next[index] = targetImage;
      next[target] = currentImage;
      return next;
    });
  }

  function addImageUrl() {
    const url = imageUrl.trim();
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        throw new Error("Unsupported image URL protocol");
      }
    } catch {
      setError("请输入有效的 http:// 或 https:// 图片链接。");
      return;
    }

    if (images.length >= 10) {
      setError("宣传图最多添加 10 张。");
      return;
    }

    setImages((current) => (current.length < 10 ? [...current, url] : current));
    setImageUrl("");
    setError("");
  }

  return (
    <div className="flex flex-col gap-3">
      <div>
        <p className="text-body-2-medium text-text-primary">{label}</p>
        {hint ? <p className="mt-1 text-caption-2-regular text-text-tertiary">{hint}</p> : null}
      </div>
      <input type="hidden" name={name} value={JSON.stringify(images)} />
      {images.length > 0 ? (
        <ol className="grid gap-3 sm:grid-cols-2">
          {images.map((url, index) => (
            <li
              key={`${url}-${index}`}
              className="overflow-hidden rounded-2xl border border-border-button-default bg-background-secondary-default"
            >
              <img src={url} alt={`宣传图 ${index + 1}`} className="aspect-video w-full object-cover" />
              <div className="flex items-center justify-between gap-2 p-2">
                <span className="text-caption-1-medium text-text-secondary">
                  第 {index + 1} 张
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    iconOnly
                    leadingIcon={RiArrowUpLine}
                    aria-label={`将第 ${index + 1} 张宣传图上移`}
                    disabled={index === 0 || uploading}
                    onClick={() => moveImage(index, -1)}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    iconOnly
                    leadingIcon={RiArrowDownLine}
                    aria-label={`将第 ${index + 1} 张宣传图下移`}
                    disabled={index === images.length - 1 || uploading}
                    onClick={() => moveImage(index, 1)}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    iconOnly
                    leadingIcon={RiDeleteBin6Line}
                    aria-label={`移除第 ${index + 1} 张宣传图`}
                    disabled={uploading}
                    onClick={() => setImages((current) => current.filter((_, item) => item !== index))}
                  />
                </div>
              </div>
            </li>
          ))}
        </ol>
      ) : null}
      {images.length < 10 ? (
        <>
          <FileUpload
            allowedExtensions={["png", "jpg", "jpeg", "webp", "gif"]}
            maxBytes={MAX_COVER_BYTES}
            className={uploading ? "pointer-events-none opacity-60" : undefined}
            onUploadComplete={(file) => {
              void handleFile(file);
            }}
          />
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <Input
              className="min-w-0 flex-1"
              type="url"
              label="通过图片链接添加"
              placeholder="https://example.com/image.gif"
              value={imageUrl}
              maxLength={500}
              isDisabled={uploading}
              onChange={(value) => {
                setImageUrl(value);
                setError("");
              }}
              inputDir="ltr"
              hint="链接需可公开访问，支持 http:// 或 https://。"
            />
            <Button
              type="button"
              size="small"
              disabled={uploading || !imageUrl.trim()}
              onClick={addImageUrl}
            >
              添加链接
            </Button>
          </div>
        </>
      ) : (
        <p className="text-caption-1-regular text-text-tertiary">已达到 10 张宣传图上限。</p>
      )}
      {uploading ? <p className="text-caption-1-regular text-text-tertiary">正在上传，请稍候…</p> : null}
      {error ? <p role="alert" className="text-caption-1-regular text-text-error-primary">{error}</p> : null}
    </div>
  );
}

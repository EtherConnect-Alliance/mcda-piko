"use client";

import type { FormHTMLAttributes, ReactNode } from "react";

import { toast } from "@/components/base/toast/toast";
import type { ActionResult } from "@/lib/errors";

export type ToastFormAction = (formData: FormData) => Promise<ActionResult<unknown>>;

export function ToastActionForm({
  action,
  children,
  ...props
}: Omit<FormHTMLAttributes<HTMLFormElement>, "action"> & {
  action: ToastFormAction;
  children: ReactNode;
}) {
  return (
    <form
      {...props}
      action={async (formData) => {
        const result = await action(formData);
        if (result.ok) toast.success(result.message ?? "操作成功。");
        else toast.error(result.message);
      }}
    >
      {children}
    </form>
  );
}

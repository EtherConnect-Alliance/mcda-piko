"use client";

import { useFormStatus } from "react-dom";

import { Button, type ButtonProps } from "@/components/base/buttons/button";

export function SubmitButton({
  children,
  pendingLabel = "处理中…",
  ...props
}: ButtonProps & { pendingLabel?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending || props.disabled} {...props}>
      {pending ? pendingLabel : children}
    </Button>
  );
}

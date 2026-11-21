"use client";

import { useState, useTransition, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { t } from "@/i18n";
import { Button } from "./ui";

/**
 * Two-step destructive action (no browser confirm() dialogs — they are blocked in some in-app browsers).
 * First tap asks "are you sure?", second tap runs the server action.
 */
export function ConfirmButton({
  action,
  children,
  confirmLabel = t.common.confirmDelete,
  question,
  variant = "outline",
  size = "sm",
  className,
}: {
  action: () => Promise<void>;
  children: ReactNode;
  confirmLabel?: string;
  question?: string;
  variant?: "outline" | "ghost" | "danger";
  size?: "sm" | "md";
  className?: string;
}) {
  const [asking, setAsking] = useState(false);
  const [pending, start] = useTransition();

  if (!asking) {
    return (
      <Button type="button" variant={variant} size={size} className={className} onClick={() => setAsking(true)}>
        {children}
      </Button>
    );
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {question && <span className="text-sm text-muted">{question}</span>}
      <Button
        type="button"
        variant="danger"
        size={size}
        disabled={pending}
        onClick={() => start(async () => { await action(); setAsking(false); })}
      >
        {pending && <Loader2 className="size-4 animate-spin" />}
        {confirmLabel}
      </Button>
      <Button type="button" variant="ghost" size={size} disabled={pending} onClick={() => setAsking(false)}>
        {t.common.cancel}
      </Button>
    </span>
  );
}

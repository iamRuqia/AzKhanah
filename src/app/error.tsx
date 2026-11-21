"use client";

import { useEffect } from "react";
import { TriangleAlert } from "lucide-react";
import { t } from "@/i18n";
import { Button, LinkButton } from "@/components/ui";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const offline = typeof navigator !== "undefined" && !navigator.onLine;

  return (
    <div className="grid min-h-[70dvh] place-items-center px-4 py-10 text-center">
      <div>
        <span className="mx-auto mb-5 grid size-20 place-items-center rounded-3xl bg-saffron-50 text-saffron-600"><TriangleAlert className="size-10" /></span>
        <h1 className="text-2xl font-black">{offline ? t.common.offlineTitle : t.common.errorTitle}</h1>
        <p className="mx-auto mt-2 max-w-sm text-muted">{offline ? t.common.offlineBody : t.common.unknownError}</p>
        <div className="mt-7 flex justify-center gap-3">
          <Button onClick={reset}>{t.common.tryAgain}</Button>
          <LinkButton href="/" variant="outline">{t.common.goHome}</LinkButton>
        </div>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bell, X } from "lucide-react";
import { t } from "@/i18n";
import { fmtNum } from "@/lib/format";

const POLL_MS = 30_000;

/**
 * Keeps the seller's dashboard fresh without a reload:
 *  - polls the pending-order count every 30 s (only while the tab is visible, tiny JSON → low data),
 *  - shows a toast when new orders arrive and refreshes server data (badges, lists),
 *  - shows "(۲)" in the browser tab title.
 */
export function NewOrderWatcher({ pending }: { pending: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const last = useRef(pending);
  const [fresh, setFresh] = useState(0);

  useEffect(() => {
    last.current = pending;
  }, [pending]);

  useEffect(() => {
    async function poll() {
      if (document.hidden) return;
      try {
        const res = await fetch("/api/dashboard/pending", { cache: "no-store" });
        if (!res.ok) return;
        const { pending: now } = (await res.json()) as { pending: number };
        if (now > last.current) setFresh(now - last.current);
        if (now !== last.current) {
          last.current = now;
          router.refresh();
        }
      } catch {
        /* offline — try again next tick */
      }
    }
    const id = setInterval(poll, POLL_MS);
    const onVisible = () => !document.hidden && poll();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router]);

  // Tab title badge (re-applied after every navigation because Next rewrites the title)
  useEffect(() => {
    const base = document.title.replace(/^\([^)]*\)\s/, "");
    document.title = pending > 0 ? `(${fmtNum(pending)}) ${base}` : base;
  }, [pending, pathname]);

  useEffect(() => {
    if (!fresh) return;
    const id = setTimeout(() => setFresh(0), 10_000);
    return () => clearTimeout(id);
  }, [fresh]);

  if (!fresh) return null;
  return (
    <div role="status" className="animate-toast fixed inset-x-4 top-4 z-50 mx-auto flex max-w-sm items-center gap-3 rounded-2xl border border-saffron-200 bg-surface p-3 shadow-pop lg:start-auto lg:end-6 lg:mx-0">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-saffron-400 text-ink">
        <Bell className="size-5" />
      </span>
      <Link href="/dashboard/orders?status=pending" onClick={() => setFresh(0)} className="flex-1 font-bold">
        {fmtNum(fresh)} {t.dashboard.newOrdersBadge} 🎉
        <span className="block text-sm font-semibold text-brand-700">{t.dashboard.viewOrders} ←</span>
      </Link>
      <button type="button" onClick={() => setFresh(0)} aria-label={t.common.cancel} className="grid size-8 place-items-center rounded-lg text-faint hover:bg-sand">
        <X className="size-4" />
      </button>
    </div>
  );
}

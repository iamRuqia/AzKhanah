"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Copy, History } from "lucide-react";
import { trackOrderAction } from "@/actions/track";
import { t } from "@/i18n";
import { useCart } from "./cart";
import { ActionForm, Field, Input, SubmitButton } from "./form";
import { btn, Card } from "./ui";

const KEY = "azk-orders-v1";

function readCodes(): string[] {
  try {
    const arr = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(arr) ? arr.filter((c) => typeof c === "string") : [];
  } catch {
    return [];
  }
}

/** Tracking code, centred, with a button that copies it. The code reads left to right. */
export function TrackingCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = code;
      ta.setAttribute("readonly", "");
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <div className="mt-2 flex flex-col items-center gap-2 text-center">
      <p dir="ltr" className="text-2xl font-black tracking-wider text-brand-800">
        {code}
      </p>
      <button type="button" onClick={copy} className={btn("outline", "sm")}>
        {copied ? <Check className="size-4 text-brand-600" /> : <Copy className="size-4" />}
        {copied ? t.common.copied : t.order.copyCode}
      </button>
    </div>
  );
}

/** Runs once on the "order placed" page: empties the cart and remembers the tracking codes on this device. */
export function OrderPlacedEffect({ codes }: { codes: string[] }) {
  const { clear, ready } = useCart();
  useEffect(() => {
    if (!ready) return;
    clear();
    try {
      const merged = [...new Set([...codes, ...readCodes()])].slice(0, 20);
      localStorage.setItem(KEY, JSON.stringify(merged));
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  return null;
}

export function TrackForm() {
  return (
    <ActionForm action={trackOrderAction} className="space-y-4">
      <Field label={t.order.trackCode} name="code">
        <Input name="code" ltr placeholder="AK-XXXXXXXXXX" autoCapitalize="characters" autoComplete="off" spellCheck={false} />
      </Field>
      <SubmitButton className="w-full" size="lg">{t.order.trackButton}</SubmitButton>
    </ActionForm>
  );
}

export function MyOrders() {
  const [codes, setCodes] = useState<string[]>([]);
  useEffect(() => setCodes(readCodes()), []);
  if (!codes.length) return null;
  return (
    <Card className="mt-6 p-5">
      <h2 className="mb-3 flex items-center gap-2 font-extrabold"><History className="size-5 text-brand-600" />{t.order.myOrders}</h2>
      <ul className="divide-y divide-line">
        {codes.map((c) => (
          <li key={c}>
            <Link href={`/order/${c}`} className="ltr flex items-center justify-between py-3 font-semibold text-brand-700 hover:underline">
              {c}
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

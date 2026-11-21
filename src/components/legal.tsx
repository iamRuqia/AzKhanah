import type { ReactNode } from "react";
import { fmtDate } from "@/lib/format";
import { isoToDate } from "@/lib/dates";

export type LegalSection = { title: string; body?: string[]; items?: string[] };

/** Shared layout for the Terms and Privacy pages. */
export function LegalPage({
  title,
  intro,
  sections,
  updated,
  footer,
}: {
  title: string;
  intro: string;
  sections: LegalSection[];
  updated: string; // ISO day
  footer?: ReactNode;
}) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
      <h1 className="text-3xl font-black sm:text-4xl">{title}</h1>
      <p className="mt-2 text-sm text-faint">آخرین به‌روزرسانی: {fmtDate(isoToDate(updated))}</p>
      <p className="mt-6 rounded-2xl bg-brand-50 px-5 py-4 leading-8 text-brand-900">{intro}</p>

      <div className="mt-8 space-y-8">
        {sections.map((s, i) => (
          <section key={s.title}>
            <h2 className="mb-3 text-xl font-extrabold">
              {i + 1}. {s.title}
            </h2>
            {s.body?.map((p) => (
              <p key={p} className="mb-3 leading-9 text-muted">
                {p}
              </p>
            ))}
            {s.items && (
              <ul className="list-disc space-y-1.5 ps-6 leading-9 text-muted marker:text-brand-500">
                {s.items.map((it) => (
                  <li key={it}>{it}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
      {footer && <div className="mt-10 border-t border-line pt-6 text-sm text-muted">{footer}</div>}
    </article>
  );
}

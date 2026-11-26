"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { Check, ChevronDown, Search } from "lucide-react";
import { getCountries, getCountryCallingCode, parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js/min";
import { t } from "@/i18n";
import { toLatinDigits } from "@/lib/format";
import { useFormCtx } from "./form";

/**
 * Phone input with a country picker (flag + dial code) listing every country. It submits ONE hidden field
 * (`name`, default "phone") containing the full international number, e.g. +989123456789.
 * It does not restrict countries; the server decides what is acceptable.
 */

type Country = { iso: CountryCode; dial: string; name: string };

const flagSrc = (iso: string) => `/flags/${iso}.svg`;

function Flag({ iso }: { iso: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={flagSrc(iso)}
      alt=""
      width={24}
      height={16}
      loading="lazy"
      className="h-4 w-6 shrink-0 rounded-[3px] object-cover ring-1 ring-black/10"
      onError={(e) => (e.currentTarget.style.visibility = "hidden")}
    />
  );
}

function buildCountries(): Country[] {
  let names: Intl.DisplayNames | null = null;
  try {
    names = new Intl.DisplayNames(["fa-AF", "fa"], { type: "region" });
  } catch {
    /* fall back to ISO codes */
  }
  return getCountries()
    .map((iso) => {
      let name: string = iso;
      try {
        name = names?.of(iso) ?? iso;
      } catch {
        /* keep ISO */
      }
      return { iso, dial: getCountryCallingCode(iso), name };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "fa"));
}

/** What to send to the server for what the person typed. */
function compose(text: string, country: CountryCode): string {
  const s = toLatinDigits(text).trim().replace(/^00/, "+");
  if (!s) return "";
  const p = parsePhoneNumberFromString(s, country);
  if (p) return p.number;
  if (s.startsWith("+")) return s.replace(/[^\d+]/g, "");
  return `+${getCountryCallingCode(country)}${s.replace(/\D/g, "").replace(/^0+/, "")}`;
}

export function PhoneField({
  name = "phone",
  defaultCountry = "AF",
  autoComplete,
  placeholder,
}: {
  name?: string;
  defaultCountry?: string;
  autoComplete?: string;
  placeholder?: string;
}) {
  const { fieldErrors, values } = useFormCtx();
  const invalid = !!fieldErrors?.[name];

  // Restore what was typed after a failed submit (the server echoes the full international number).
  const initial = useMemo(() => {
    const prev = parsePhoneNumberFromString(values?.[name] ?? "");
    if (prev?.country) return { country: prev.country as CountryCode, text: prev.nationalNumber };
    return { country: defaultCountry as CountryCode, text: values?.[name] ?? "" };
  }, [values, name, defaultCountry]);

  const [country, setCountry] = useState<CountryCode>(initial.country);
  const [text, setText] = useState(initial.text);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const countries = useMemo(() => (open ? buildCountries() : []), [open]);

  useEffect(() => {
    if (!open) return;
    search.current?.focus();
    const onDown = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const shown = useMemo(() => {
    const q = toLatinDigits(query).trim().toLowerCase().replace(/^\+/, "");
    const list = q
      ? countries.filter((c) => c.name.includes(q) || c.iso.toLowerCase() === q || c.iso.toLowerCase().startsWith(q) || c.dial.startsWith(q))
      : countries;
    // The default country first, then the rest in Dari alphabetical order.
    return [...list].sort((a, b) => Number(b.iso === defaultCountry) - Number(a.iso === defaultCountry));
  }, [countries, query, defaultCountry]);

  const pick = (iso: CountryCode) => {
    setCountry(iso);
    setOpen(false);
    setQuery("");
  };

  const onType = (v: string) => {
    setText(v);
    // Typing a full international number ("+98…") switches the flag to match.
    const s = toLatinDigits(v).trim().replace(/^00/, "+");
    if (s.startsWith("+")) {
      const p = parsePhoneNumberFromString(s);
      if (p?.country && getCountryCallingCode(p.country) !== getCountryCallingCode(country)) setCountry(p.country);
    }
  };

  const dial = getCountryCallingCode(country);

  return (
    <div ref={root} className="relative" dir="ltr">
      <input type="hidden" name={name} value={compose(text, country)} />
      <div
        className={clsx(
          "flex h-12 items-stretch rounded-xl border bg-surface transition focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-100",
          invalid ? "border-red-400" : "border-line",
        )}
      >
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={t.phone.pickCountry}
          className="flex shrink-0 items-center gap-1.5 rounded-s-xl border-e border-line px-3 text-sm font-semibold hover:bg-sand"
        >
          <Flag iso={country} />
          <span className="tabular-nums">+{dial}</span>
          <ChevronDown className="size-4 text-faint" />
        </button>
        <input
          id={name}
          type="tel"
          inputMode="tel"
          autoComplete={autoComplete}
          value={text}
          onChange={(e) => onType(e.target.value)}
          placeholder={placeholder}
          aria-invalid={invalid}
          className="min-w-0 flex-1 rounded-e-xl bg-transparent px-3.5 text-[15px] text-start text-ink placeholder:text-faint focus:outline-none"
        />
      </div>

      {open && (
        <div className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-line bg-surface shadow-lg">
          <div className="flex items-center gap-2 border-b border-line px-3" dir="rtl">
            <Search className="size-4 shrink-0 text-faint" />
            <input
              ref={search}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault(); // never submit the form from here
                  if (shown[0]) pick(shown[0].iso);
                }
              }}
              placeholder={t.phone.searchCountry}
              className="h-11 w-full bg-transparent text-sm focus:outline-none"
            />
          </div>
          <ul role="listbox" dir="rtl" className="max-h-64 overflow-y-auto py-1">
            {shown.map((c) => (
              <li key={c.iso} role="option" aria-selected={c.iso === country}>
                <button
                  type="button"
                  onClick={() => pick(c.iso)}
                  className="flex w-full items-center gap-3 px-3 py-2 text-start text-sm hover:bg-sand"
                >
                  <Flag iso={c.iso} />
                  <span className="flex-1 truncate">{c.name}</span>
                  <span dir="ltr" className="tabular-nums text-muted">
                    +{c.dial}
                  </span>
                  {c.iso === country && <Check className="size-4 text-brand-600" />}
                </button>
              </li>
            ))}
            {shown.length === 0 && <li className="px-3 py-4 text-center text-sm text-muted">{t.phone.noCountry}</li>}
          </ul>
        </div>
      )}
    </div>
  );
}

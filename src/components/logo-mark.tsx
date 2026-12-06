import clsx from "clsx";

/** پیشنهاد ۱: خانهٔ سبز تیره با قلب زعفرانی (لوگوی برند از خانه). */
const GREEN = "#165036";
const SAFFRON = "#f6b73c";
const WINDOW = "#0e3a28";

export function LogoMarkGraphic({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 56 56" className={clsx("size-10 shrink-0", className)} aria-hidden>
      <path
        fill={GREEN}
        d="M10 26c2-6 5-10 7-14 1.2 3 2.5 5.5 4 7.5-2.5 1-4.5 3.5-5.5 6.5Zm4 22c-1.5-4-1-8 1-11 1 2 2.5 3.5 4.5 4.5-1 3-1 5.5 0 8.5Z"
      />
      <path fill={GREEN} d="M18 22 28 11l18 14v22H18V22Z" />
      <rect x="14" y="13" width="5" height="9" rx="1" fill={GREEN} />
      <rect x="23" y="20" width="14" height="11" rx="1.5" fill={WINDOW} />
      <path d="M30 20v11M23 25.5h14" stroke={GREEN} strokeWidth="1.4" strokeLinecap="round" />
      <path
        fill={SAFFRON}
        d="M28 45.5c0 0-11-8.5-11-15.2C17 25.5 20.5 22 25 22c1.6 0 3 1.2 3 1.2s1.4-1.2 3-1.2c4.5 0 8 3.5 8 8.3 0 6.7-11 15.2-11 15.2Z"
      />
    </svg>
  );
}
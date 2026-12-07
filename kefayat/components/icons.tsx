import type { ReactNode } from "react";

type IconProps = { className?: string };

function base(path: ReactNode, className?: string) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">
      {path}
    </svg>
  );
}

export function UserIcon({ className }: IconProps) {
  return base(
    <>
      <circle cx="12" cy="8" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M5 19.2c1.4-3.2 3.8-4.7 7-4.7s5.6 1.5 7 4.7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </>,
    className,
  );
}

export function CartIcon({ className }: IconProps) {
  return base(
    <>
      <path d="M4 6h2.2l1.6 9.2a1.5 1.5 0 0 0 1.5 1.3H17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M8 8.5h11l-1.4 6.2H9.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="10" cy="19" r="1.3" fill="currentColor" />
      <circle cx="17" cy="19" r="1.3" fill="currentColor" />
    </>,
    className,
  );
}

export function PinIcon({ className }: IconProps) {
  return base(
    <>
      <path d="M12 21s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10z" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="11" r="2" fill="currentColor" />
    </>,
    className,
  );
}

export function CategoryGlyph({ slug }: { slug: string }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const };
  const body: Record<string, ReactNode> = {
    food: (
      <>
        <path d="M5 10h14v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z" {...common} />
        <path d="M8 10V8a4 4 0 0 1 8 0v2" {...common} />
      </>
    ),
    produce: (
      <>
        <circle cx="12" cy="13" r="5" {...common} />
        <path d="M12 8c2-3 5-3 6-1" {...common} />
      </>
    ),
    dairy: (
      <>
        <path d="M8 5h8l1 14H7z" {...common} />
        <path d="M9 9h6" {...common} />
      </>
    ),
    drinks: (
      <>
        <path d="M8 4h8l-1 16H9z" {...common} />
        <path d="M9 10h6" {...common} />
      </>
    ),
    meat: (
      <>
        <path d="M7 14c1-5 9-7 12-1 1 3-1 6-5 6-4 1-8-1-7-5z" {...common} />
      </>
    ),
    bakery: (
      <>
        <circle cx="9" cy="13" r="3.2" {...common} />
        <circle cx="15" cy="12" r="3.2" {...common} />
      </>
    ),
    cleaning: (
      <>
        <rect x="7" y="6" width="10" height="13" rx="2" {...common} />
        <path d="M10 6V4h4v2" {...common} />
      </>
    ),
    home: (
      <>
        <path d="M6 12h12l-1 6H7z" {...common} />
        <path d="M8 12V9h8v3" {...common} />
      </>
    ),
    hygiene: (
      <>
        <rect x="5" y="9" width="14" height="6" rx="3" {...common} />
      </>
    ),
    snacks: (
      <>
        <rect x="6" y="7" width="12" height="11" rx="2" {...common} />
        <path d="M6 11h12M10 7v11M14 7v11" {...common} />
      </>
    ),
  };
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" focusable="false">
      {body[slug] ?? body.food}
    </svg>
  );
}

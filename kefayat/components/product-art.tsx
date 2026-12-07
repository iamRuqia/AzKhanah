import type { ReactNode } from "react";

const frames: Record<string, { bg: string; draw: ReactNode }> = {
  rice: {
    bg: "#f4e4c4",
    draw: (
      <>
        <path d="M58 78h84l10 78H48z" fill="#f7f1e4" stroke="#0e4d30" strokeWidth="4" />
        <path d="M70 78c8 16 52 16 60 0" fill="none" stroke="#c4550a" strokeWidth="4" />
        <circle cx="86" cy="118" r="4" fill="#e6d3a2" />
        <circle cx="104" cy="128" r="4" fill="#e6d3a2" />
        <circle cx="120" cy="116" r="4" fill="#e6d3a2" />
        <path d="M78 58h44l8 20H70z" fill="#0e4d30" />
      </>
    ),
  },
  oil: {
    bg: "#fff3d8",
    draw: (
      <>
        <rect x="86" y="36" width="28" height="18" rx="4" fill="#0e4d30" />
        <path d="M78 70h44l8 90H70z" fill="#f2c14e" stroke="#c4550a" strokeWidth="4" />
        <rect x="84" y="54" width="32" height="18" fill="#ffe7a3" />
        <path d="M88 104h24" stroke="#fff" strokeWidth="4" />
      </>
    ),
  },
  flour: {
    bg: "#f7f1e6",
    draw: (
      <>
        <path d="M62 70h76l12 86H50z" fill="#fff" stroke="#8a5a32" strokeWidth="4" />
        <path d="M62 70c10-24 66-24 76 0" fill="#f3e2c4" stroke="#8a5a32" strokeWidth="4" />
        <rect x="78" y="104" width="44" height="28" rx="6" fill="#0e4d30" />
      </>
    ),
  },
  apple: {
    bg: "#e7f6df",
    draw: (
      <>
        <circle cx="100" cy="112" r="48" fill="#d63b2f" />
        <path d="M100 64c8 14 8 22 0 30" fill="none" stroke="#6b3a22" strokeWidth="4" />
        <path d="M104 70c16-8 28 2 26 16" fill="#2f8a45" />
        <ellipse cx="84" cy="100" rx="10" ry="16" fill="#fff" opacity="0.28" />
      </>
    ),
  },
  potato: {
    bg: "#f6ecd8",
    draw: (
      <>
        <ellipse cx="92" cy="116" rx="42" ry="32" fill="#c48a45" transform="rotate(-18 92 116)" />
        <ellipse cx="122" cy="100" rx="28" ry="20" fill="#d7a15c" transform="rotate(16 122 100)" />
        <circle cx="80" cy="108" r="3" fill="#8a5a32" />
        <circle cx="104" cy="124" r="3" fill="#8a5a32" />
      </>
    ),
  },
  onion: {
    bg: "#fde8f0",
    draw: (
      <>
        <ellipse cx="100" cy="120" rx="42" ry="46" fill="#f4d2e4" stroke="#b85c8a" strokeWidth="4" />
        <path d="M100 74c-8 10-6 20 0 28c6-8 8-18 0-28z" fill="#2f8a45" />
        <path d="M100 90v62" stroke="#e7b4cc" strokeWidth="3" />
      </>
    ),
  },
  milk: {
    bg: "#e7f3fb",
    draw: (
      <>
        <path d="M70 58h60l8 104H62z" fill="#fff" stroke="#7ea4c4" strokeWidth="4" />
        <path d="M70 58h60l-8 22H78z" fill="#d7ebf8" />
        <rect x="82" y="100" width="36" height="28" rx="4" fill="#0e4d30" />
      </>
    ),
  },
  yogurt: {
    bg: "#f4f7fb",
    draw: (
      <>
        <path d="M62 88h76l-8 62H70z" fill="#fff" stroke="#b9c7d6" strokeWidth="4" />
        <ellipse cx="100" cy="88" rx="38" ry="12" fill="#fff" stroke="#b9c7d6" strokeWidth="4" />
        <path d="M78 112h44" stroke="#e36a12" strokeWidth="4" />
      </>
    ),
  },
  cheese: {
    bg: "#fff6d8",
    draw: (
      <>
        <path d="M46 140l70-78 48 78z" fill="#f2c14e" stroke="#c4550a" strokeWidth="4" />
        <circle cx="96" cy="112" r="7" fill="#fff3c4" />
        <circle cx="118" cy="128" r="5" fill="#fff3c4" />
      </>
    ),
  },
  water: {
    bg: "#e5f4fb",
    draw: (
      <>
        <rect x="84" y="40" width="32" height="14" rx="3" fill="#1d6f9a" />
        <path d="M76 68h48l6 92H70z" fill="#8fd4ef" stroke="#1d6f9a" strokeWidth="4" />
        <path d="M96 96c8 8 8 18 0 28c-8-10-8-20 0-28z" fill="#fff" />
      </>
    ),
  },
  tea: {
    bg: "#f8ead6",
    draw: (
      <>
        <path d="M68 86h52l-6 62H74z" fill="#f4f7f8" stroke="#8a5a32" strokeWidth="4" />
        <path d="M74 110h36l-2 28H76z" fill="#c47a3a" />
        <path d="M120 98h16c10 0 16 10 10 22c-4 8-16 10-22 4" fill="none" stroke="#8a5a32" strokeWidth="4" />
        <path d="M86 70c6-12 16-12 18 0" fill="none" stroke="#c47a3a" strokeWidth="3" />
      </>
    ),
  },
  beef: {
    bg: "#fbe7df",
    draw: (
      <>
        <path d="M52 118c8-40 88-52 108-8c10 24-8 48-40 52c-36 4-74-8-68-44z" fill="#c45b4a" />
        <circle cx="78" cy="112" r="14" fill="#f3d2c4" />
        <path d="M92 104c16 6 28 22 24 36" fill="none" stroke="#8a3028" strokeWidth="3" />
      </>
    ),
  },
  chicken: {
    bg: "#fff1e4",
    draw: (
      <>
        <ellipse cx="108" cy="112" rx="46" ry="36" fill="#f2c7a0" />
        <circle cx="70" cy="104" r="22" fill="#e7b48a" />
        <path d="M132 128c16 8 22 20 10 28" fill="none" stroke="#c48a45" strokeWidth="6" strokeLinecap="round" />
        <circle cx="62" cy="100" r="3" fill="#6b3a22" />
      </>
    ),
  },
  kolche: {
    bg: "#f8ecd4",
    draw: (
      <>
        <circle cx="78" cy="108" r="32" fill="#e0b15a" stroke="#8a5a32" strokeWidth="4" />
        <circle cx="124" cy="118" r="28" fill="#f2c97a" stroke="#8a5a32" strokeWidth="4" />
        <circle cx="100" cy="78" r="22" fill="#c9843a" stroke="#8a5a32" strokeWidth="4" />
        <circle cx="78" cy="108" r="8" fill="#fff6df" />
        <circle cx="124" cy="118" r="7" fill="#fff6df" />
      </>
    ),
  },
  cake: {
    bg: "#fde8ee",
    draw: (
      <>
        <path d="M48 86h104v62H48z" fill="#f4c2d0" stroke="#b85c8a" strokeWidth="4" />
        <path d="M48 86h104v16H48z" fill="#fff" />
        <path d="M100 102v46" stroke="#fff" strokeWidth="4" />
        <circle cx="78" cy="78" r="8" fill="#e36a12" />
        <circle cx="122" cy="74" r="8" fill="#0e4d30" />
      </>
    ),
  },
  bread: {
    bg: "#f8ecd8",
    draw: (
      <>
        <ellipse cx="100" cy="112" rx="62" ry="36" fill="#e0a15a" stroke="#8a5a32" strokeWidth="4" />
        <path d="M62 112h76" stroke="#c4843a" strokeWidth="4" />
        <path d="M78 98c8 8 12 8 20 0M104 98c8 8 12 8 20 0" fill="none" stroke="#8a5a32" strokeWidth="3" />
      </>
    ),
  },
  detergent: {
    bg: "#e7f4fb",
    draw: (
      <>
        <rect x="64" y="58" width="72" height="92" rx="8" fill="#1d6f9a" />
        <rect x="76" y="78" width="48" height="28" rx="4" fill="#fff" />
        <circle cx="100" cy="124" r="10" fill="#e36a12" />
      </>
    ),
  },
  dishsoap: {
    bg: "#e8f7f2",
    draw: (
      <>
        <rect x="88" y="42" width="24" height="16" rx="4" fill="#0e4d30" />
        <path d="M74 70h52l6 86H68z" fill="#7dcea0" stroke="#0e4d30" strokeWidth="4" />
        <circle cx="70" cy="64" r="8" fill="#fff" opacity="0.8" />
        <circle cx="132" cy="78" r="6" fill="#fff" opacity="0.8" />
      </>
    ),
  },
  pot: {
    bg: "#eef2f4",
    draw: (
      <>
        <path d="M58 96h84l-8 52H66z" fill="#d5dde3" stroke="#5c6b73" strokeWidth="4" />
        <path d="M54 96h92" stroke="#5c6b73" strokeWidth="6" strokeLinecap="round" />
        <path d="M86 78h28" stroke="#8a949b" strokeWidth="6" strokeLinecap="round" />
        <path d="M46 112h-12M166 112h-12" stroke="#5c6b73" strokeWidth="6" strokeLinecap="round" />
      </>
    ),
  },
  towel: {
    bg: "#e7f3ea",
    draw: (
      <>
        <rect x="58" y="52" width="84" height="104" rx="10" fill="#f4f7f4" stroke="#0e4d30" strokeWidth="4" />
        <path d="M58 78h84" stroke="#e36a12" strokeWidth="8" />
        <path d="M74 100v40M100 100v40M126 100v40" stroke="#d5e4d8" strokeWidth="4" />
      </>
    ),
  },
  soap: {
    bg: "#e7f6f2",
    draw: (
      <>
        <rect x="52" y="78" width="96" height="52" rx="18" fill="#f7f4ea" stroke="#7dcea0" strokeWidth="4" />
        <rect x="64" y="90" width="72" height="28" rx="12" fill="#d8f3e4" />
      </>
    ),
  },
  toothpaste: {
    bg: "#eaf3fb",
    draw: (
      <>
        <path d="M48 118l36-40h52l16 28v24H48z" fill="#fff" stroke="#1d6f9a" strokeWidth="4" />
        <rect x="118" y="92" width="28" height="22" rx="4" fill="#e36a12" />
        <path d="M64 108h40" stroke="#1d6f9a" strokeWidth="4" />
      </>
    ),
  },
  chocolate: {
    bg: "#f6e6d4",
    draw: (
      <>
        <rect x="52" y="64" width="96" height="78" rx="8" fill="#6b3a22" />
        <path d="M52 90h96M52 116h96M84 64v78M116 64v78" stroke="#c9843a" strokeWidth="3" />
      </>
    ),
  },
  raisins: {
    bg: "#f8e8dc",
    draw: (
      <>
        <ellipse cx="86" cy="110" rx="16" ry="22" fill="#6b3a22" transform="rotate(-20 86 110)" />
        <ellipse cx="114" cy="104" rx="16" ry="22" fill="#8a4b2a" transform="rotate(18 114 104)" />
        <ellipse cx="104" cy="132" rx="16" ry="20" fill="#5a2e1c" transform="rotate(-8 104 132)" />
        <ellipse cx="128" cy="128" rx="14" ry="18" fill="#a35b34" transform="rotate(24 128 128)" />
      </>
    ),
  },
};

export function ProductArt({ art }: { art: string }) {
  const frame = frames[art] ?? frames.rice;
  return (
    <svg className="art" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
      <rect width="200" height="200" fill={frame?.bg ?? "#f7f4ee"} />
      <circle cx="168" cy="32" r="26" fill="#fff" opacity="0.35" />
      {frame?.draw}
    </svg>
  );
}

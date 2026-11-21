import { ImageResponse } from "next/og";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

/** App icon (favicon + PWA icon): the AZ KHANA house mark. */
export default function Icon() {
  return new ImageResponse(
    (
      <svg width="512" height="512" viewBox="0 0 40 40">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#2c9a60" />
            <stop offset="1" stopColor="#165036" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="9" fill="url(#g)" />
        <path d="M8 19.6 20 9.2l12 10.4V30a2.2 2.2 0 0 1-2.2 2.2H10.2A2.2 2.2 0 0 1 8 30z" fill="#fffefb" />
        <path d="M15.6 32.2v-6.6a4.4 4.4 0 0 1 8.8 0v6.6z" fill="#1e7f4d" />
        <circle cx="29.6" cy="10.4" r="3.3" fill="#f6b73c" />
      </svg>
    ),
    size,
  );
}

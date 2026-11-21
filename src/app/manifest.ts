import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "از خانه | AZ KHANA",
    short_name: "از خانه",
    description: "پلتفرم کار و تجارت خانگی در افغانستان",
    lang: "fa-AF",
    dir: "rtl",
    start_url: "/",
    display: "standalone",
    background_color: "#faf8f2",
    theme_color: "#1e7f4d",
    icons: [
      { src: "/icon", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon", sizes: "192x192", type: "image/png", purpose: "any" },
    ],
  };
}

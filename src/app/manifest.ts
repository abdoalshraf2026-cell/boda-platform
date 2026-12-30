import type { MetadataRoute } from "next";

/** Web app manifest: the platform installs from the browser as an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BODA SOFTWARE SOLUTIONS",
    short_name: "BODA",
    description:
      "منصة BODA لتعليم البرمجة وتطوير المواقع والتطبيقات والذكاء الاصطناعي، بكورسات عملية ومشاريع حقيقية.",
    lang: "ar",
    dir: "rtl",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#05070D",
    theme_color: "#05070D",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "الكورسات", short_name: "الكورسات", url: "/courses" },
      { name: "المسارات", short_name: "المسارات", url: "/paths" },
      { name: "المشاريع", short_name: "المشاريع", url: "/projects" },
    ],
  };
}

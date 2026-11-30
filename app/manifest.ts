import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Habari Mali",
    short_name: "Habari Mali",
    description:
      "Property, investment, and business news from Nairobi and East Africa — install the Habari Mali app.",
    start_url: "/",
    display: "standalone",
    background_color: "#fbf5ec",
    theme_color: "#12294a",
    orientation: "portrait-primary",
    categories: ["news", "magazines", "business", "finance"],
    icons: [
      { src: "/icons/icon-192.png?v=2", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png?v=2", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png?v=2", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
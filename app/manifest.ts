import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Habari Mali",
    short_name: "Habari Mali",
    description:
      "Property, investment, and business news from Habari Mali — install for the app experience.",
    start_url: "/",
    display: "standalone",
    background_color: "#f7f4ef",
    theme_color: "#0b1f24",
    orientation: "portrait-primary",
    categories: ["news", "magazines", "business", "finance"],
    icons: [
      {
        src: "/icons/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}

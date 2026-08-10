import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MedInsight",
    short_name: "MedInsight",
    description:
      "Healthcare news, local editions, and bingeable fiction from MedInsight — install for the app experience.",
    start_url: "/",
    display: "standalone",
    background_color: "#f7f4ef",
    theme_color: "#0b1f24",
    orientation: "portrait-primary",
    categories: ["news", "magazines", "health"],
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

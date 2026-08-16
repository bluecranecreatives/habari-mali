import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/utils";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "Googlebot", allow: "/", disallow: ["/admin", "/api"] },
      { userAgent: "Googlebot-News", allow: "/", disallow: ["/admin", "/api"] },
      { userAgent: "*", allow: "/", disallow: ["/admin", "/api"] },
    ],
    sitemap: [siteUrl("/sitemap.xml"), siteUrl("/news-sitemap.xml")],
    host: siteUrl("/").replace(/\/$/, ""),
  };
}

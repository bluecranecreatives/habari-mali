import type { Metadata } from "next";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import "./globals.css";
import { organizationSchema, websiteSchema, JsonLd } from "@/lib/seo/schema";
import { Providers } from "@/components/providers";
import { AdSenseLoader } from "@/components/ads/adsense";
import { getAdSenseConfig } from "@/lib/ads/adsense-config";

const display = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const body = Source_Sans_3({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "MedInsight — Healthcare news & information",
    template: "%s · MedInsight",
  },
  description:
    "International healthcare news, medical research, public health, policy, and related affairs from MedInsight.",
  openGraph: {
    type: "website",
    siteName: "MedInsight",
    title: "MedInsight",
    description: "Healthcare-first international digital publication.",
  },
  twitter: {
    card: "summary_large_image",
    title: "MedInsight",
    description: "Healthcare-first international digital publication.",
  },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  let adsenseClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT || "";
  try {
    const cfg = await getAdSenseConfig();
    adsenseClient = cfg.clientId || adsenseClient;
  } catch {
    // DB may be unavailable during build
  }

  return (
    <html lang="en">
      <body className={`${display.variable} ${body.variable} antialiased`}>
        <Providers>
          {adsenseClient ? <AdSenseLoader clientId={adsenseClient} /> : null}
          <JsonLd data={[organizationSchema(), websiteSchema()]} />
          {children}
        </Providers>
      </body>
    </html>
  );
}

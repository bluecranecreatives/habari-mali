import { AdSenseLoader } from "@/components/ads/adsense";
import { CookieConsent } from "@/components/legal/cookie-consent";
import { InstallAppPrompt } from "@/components/pwa/install-prompt";
import { RegisterServiceWorker } from "@/components/pwa/register-sw";
import { getAdSenseConfig } from "@/lib/ads/adsense-config";
import { organizationSchema, websiteSchema, JsonLd } from "@/lib/seo/schema";
import type { Metadata, Viewport } from "next";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import "./globals.css";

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
    default: "Habari Mali — Property, investment & business news",
    template: "%s · Habari Mali",
  },
  description:
    "Property news, investment briefings, and business coverage for Kenya, East Africa, and global markets.",
  applicationName: "Habari Mali",
  appleWebApp: {
    capable: true,
    title: "Habari Mali",
    statusBarStyle: "default",
  },
  openGraph: {
    type: "website",
    siteName: "Habari Mali",
    title: "Habari Mali",
    description: "Property, investment, and business news for East Africa and global markets.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Habari Mali",
    description: "Property, investment, and business news for East Africa and global markets.",
  },
};

export const viewport: Viewport = {
  themeColor: "#0b1f24",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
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
      <head>
        <link rel="preconnect" href="https://wsrv.nl" crossOrigin="" />
        <link rel="dns-prefetch" href="https://wsrv.nl" />
        <link rel="preconnect" href="https://images.unsplash.com" crossOrigin="" />
        <link rel="dns-prefetch" href="https://images.unsplash.com" />
      </head>
      <body className={`${display.variable} ${body.variable} antialiased`}>
        {adsenseClient ? <AdSenseLoader clientId={adsenseClient} /> : null}
        <RegisterServiceWorker />
        <JsonLd data={[organizationSchema(), websiteSchema()]} />
        {children}
        <InstallAppPrompt />
        <CookieConsent />
      </body>
    </html>
  );
}

import { AdSenseLoader } from "@/components/ads/adsense";
import { CookieConsent } from "@/components/legal/cookie-consent";
import { InstallAppPrompt } from "@/components/pwa/install-prompt";
import { RegisterServiceWorker } from "@/components/pwa/register-sw";
import { getAdSenseConfig } from "@/lib/ads/adsense-config";
import { prisma } from "@/lib/db";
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

export async function generateMetadata(): Promise<Metadata> {
  let google = process.env.GOOGLE_SITE_VERIFICATION?.trim() || "";
  try {
    const row = await prisma.setting.findUnique({
      where: { key: "seo.googleSiteVerification" },
    });
    if (row?.value?.trim()) google = row.value.trim();
  } catch {
    // DB may be unavailable during build
  }

  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://habarimali.com"),
    title: {
      default: "Habari Mali — Property, investment & business news",
      template: "%s · Habari Mali",
    },
    description:
      "Property, investment and business news for Kenya, East Africa and global markets.",
    applicationName: "Habari Mali",
    icons: {
      icon: [
        { url: "/icons/favicon-32.png?v=2", sizes: "32x32", type: "image/png" },
        { url: "/icons/icon-192.png?v=2", sizes: "192x192", type: "image/png" },
        { url: "/icons/icon.svg?v=2", type: "image/svg+xml" },
      ],
      apple: "/icons/apple-icon.png?v=2",
      shortcut: "/icons/favicon-32.png?v=2",
    },
    appleWebApp: {
      capable: true,
      title: "Habari Mali",
      statusBarStyle: "default",
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    verification: google ? { google } : undefined,
    openGraph: {
      type: "website",
      siteName: "Habari Mali",
      title: "Habari Mali",
      description: "Property, investment, and business news for East Africa and global markets.",
      images: [{ url: "/brand/og.png?v=3", width: 1200, height: 630, alt: "Habari Mali" }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Habari Mali",
      description: "Property, investment, and business news for East Africa and global markets.",
      images: ["/brand/og.png?v=3"],
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#12294a",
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

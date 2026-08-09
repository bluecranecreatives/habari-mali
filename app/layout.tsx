import type { Metadata } from "next";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import "./globals.css";
import { organizationSchema, websiteSchema, JsonLd } from "@/lib/seo/schema";
import { Providers } from "@/components/providers";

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

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${body.variable} antialiased`}>
        <Providers>
          <JsonLd data={[organizationSchema(), websiteSchema()]} />
          {children}
        </Providers>
      </body>
    </html>
  );
}

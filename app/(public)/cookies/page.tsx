import { LegalPage } from "@/components/marketing/legal-page";

export const metadata = { title: "Cookie Policy" };

export default function CookiesPage() {
  return (
    <LegalPage title="Cookie Policy">
      <p>
        Essential cookies support authentication and security. Analytics cookies (first-party and
        optional GA4) help us understand usage. Advertising cookies load only when an ad provider
        is configured and consent rules are applied in production.
      </p>
    </LegalPage>
  );
}

import { LegalPage } from "@/components/marketing/legal-page";

export const metadata = { title: "Cookie Policy" };

export default function CookiesPage() {
  return (
    <LegalPage title="Cookie Policy">
      <p>
        Essential cookies support authentication, security, and your edition/location preference
        (including automatic country detection from IP or, when you allow it, browser location).
        Analytics cookies (first-party and optional GA4) help us understand usage and load only after
        you choose &quot;Accept analytics&quot; on the consent banner, or when otherwise required for
        core product functionality.
      </p>
      <p>
        Advertising cookies load only when an ad provider is configured. You can change your
        preference by clearing site data for habarimali.news (or localhost in development) and
        revisiting the site.
      </p>
    </LegalPage>
  );
}

import { LegalPage } from "@/components/marketing/legal-page";

export const metadata = { title: "Terms of Use" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Use">
      <p>
        By using Habari Mali you agree to use the site lawfully, respect intellectual property, and
        understand that content is informational—not investment advice. Sponsored content is labeled.
        We may update these terms; continued use constitutes acceptance of material updates.
      </p>
    </LegalPage>
  );
}

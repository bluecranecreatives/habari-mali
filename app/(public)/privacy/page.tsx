import { LegalPage } from "@/components/marketing/legal-page";

export const metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <p>
        Habari Mali processes account, newsletter, analytics, and operational data to deliver and
        improve the service. We do not sell personal data. Cookies may be used for essential
        functionality, analytics, and advertising where configured—see Cookies policy.
      </p>
      <p>
        Contact privacy@habarimali.news for access or deletion requests. Production deployments
        should map this page to counsel-approved legal text.
      </p>
    </LegalPage>
  );
}

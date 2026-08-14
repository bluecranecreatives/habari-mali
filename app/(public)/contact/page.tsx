import { LegalPage } from "@/components/marketing/legal-page";

export const metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <LegalPage title="Contact">
      <p>Editorial: editorial@habarimali.news</p>
      <p>Corrections: corrections@habarimali.news</p>
      <p>Advertising: advertise@habarimali.news</p>
      <p>General: hello@habarimali.news</p>
      <p>For urgent corrections, include the article URL and a clear description of the issue.</p>
    </LegalPage>
  );
}

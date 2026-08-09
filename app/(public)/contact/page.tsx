import { LegalPage } from "@/components/marketing/legal-page";

export const metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <LegalPage title="Contact">
      <p>Editorial: editorial@medinsight.news</p>
      <p>Corrections: corrections@medinsight.news</p>
      <p>Advertising: advertise@medinsight.news</p>
      <p>General: hello@medinsight.news</p>
      <p>For urgent corrections, include the article URL and a clear description of the issue.</p>
    </LegalPage>
  );
}

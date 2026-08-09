import { LegalPage } from "@/components/marketing/legal-page";

export const metadata = { title: "Medical Disclaimer" };

export default function MedicalDisclaimerPage() {
  return (
    <LegalPage title="Medical Disclaimer">
      <p>
        MedInsight content is for news and educational purposes only. It is not professional medical
        advice, diagnosis, or treatment. Never disregard professional medical advice or delay seeking
        it because of something you read on this site. If you think you may have a medical emergency,
        contact local emergency services immediately.
      </p>
    </LegalPage>
  );
}

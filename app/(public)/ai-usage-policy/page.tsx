import { LegalPage } from "@/components/marketing/legal-page";

export const metadata = { title: "AI Usage Policy" };

export default function AiUsagePage() {
  return (
    <LegalPage title="AI Usage Policy">
      <p>
        MedInsight uses AI to assist journalists and editors—not to replace editorial judgment. AI
        outputs are reviewed according to category risk. We do not scrape and republish copyrighted
        fulltext; ingestion stores metadata and produces original briefs with attribution.
      </p>
      <p>
        Articles with AI assistance disclose that fact. Healthcare and high-risk claim content
        defaults to human approval.
      </p>
    </LegalPage>
  );
}

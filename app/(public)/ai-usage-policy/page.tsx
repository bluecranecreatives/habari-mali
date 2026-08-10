import { LegalPage } from "@/components/marketing/legal-page";

export const metadata = { title: "AI Usage Policy" };

export default function AiUsagePage() {
  return (
    <LegalPage title="AI Usage Policy">
      <p>
        MedInsight uses AI to assist journalists and editors—not to replace editorial judgment. AI
        outputs are reviewed according to category and claim risk. We do not scrape and republish
        copyrighted fulltext.
      </p>
      <p>
        Ingestion stores public feed metadata (headline, short description, link, image URL) and
        produces an original MedInsight briefing. Briefings are rewritten in our own words, include
        clear attribution, and link readers to the original publisher. We use at most a short
        quotation when essential. This approach aligns with common-law fair dealing / fair use
        principles for transformative news reporting; it is not a license to copy others&apos;
        work wholesale.
      </p>
      <p>
        Articles with AI assistance disclose that fact. High-risk clinical claims require human
        (and where applicable medical) review before publication.
      </p>
    </LegalPage>
  );
}

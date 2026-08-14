import { LegalPage } from "@/components/marketing/legal-page";

export const metadata = { title: "Editorial Policy" };

export default function EditorialPolicyPage() {
  return (
    <LegalPage title="Editorial Policy">
      <p>
        Habari Mali aims for accurate, sourced, internationally understandable journalism. We prefer
        primary documents and reputable outlets. Investment, markets, and property-valuation claims
        undergo heightened review.
        Corrections are documented publicly when material errors occur.
      </p>
      <p>
        Syndicated coverage is published as original Habari Mali briefings with attribution and a
        link to the original publisher—not as full republications of third-party articles. We
        rephrase source reporting to avoid plagiarism and to stay within common-law fair dealing /
        fair use norms for news reporting.
      </p>
      <p>
        AI may assist with drafts, summaries, SEO, and social copy. High-risk investment or
        valuation claims still require human review. Editors remain accountable for published work.
      </p>
    </LegalPage>
  );
}

import { LegalPage } from "@/components/marketing/legal-page";

export const metadata = { title: "Editorial Policy" };

export default function EditorialPolicyPage() {
  return (
    <LegalPage title="Editorial Policy">
      <p>
        MedInsight aims for accurate, sourced, internationally understandable journalism. We prefer
        primary documents and reputable outlets. Healthcare claims undergo heightened review.
        Corrections are documented publicly when material errors occur.
      </p>
      <p>
        Syndicated coverage is published as original MedInsight briefings with attribution and a
        link to the original publisher—not as full republications of third-party articles. We
        rephrase source reporting to avoid plagiarism and to stay within common-law fair dealing /
        fair use norms for news reporting.
      </p>
      <p>
        AI may assist with drafts, summaries, SEO, and social copy. High-risk medical claims still
        require human (and where applicable medical) review. Editors remain accountable for
        published work.
      </p>
    </LegalPage>
  );
}

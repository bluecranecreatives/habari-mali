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
        AI may assist with drafts, summaries, SEO, and social copy. AI does not automatically
        publish high-risk medical claims. Editors remain accountable for published work.
      </p>
    </LegalPage>
  );
}

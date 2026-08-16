import { LegalPage } from "@/components/marketing/legal-page";

export const metadata = { title: "Editorial Policy" };

export default function EditorialPolicyPage() {
  return (
    <LegalPage title="Editorial Policy">
      <p>
        Habari Mali publishes property, investment and business journalism. We prefer primary
        documents and reputable outlets. Material errors are corrected publicly.
      </p>
      <p>
        Wire and agency reporting is attributed. Editors remain accountable for what we publish.
      </p>
    </LegalPage>
  );
}

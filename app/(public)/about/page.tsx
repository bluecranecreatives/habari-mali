import { LegalPage } from "@/components/marketing/legal-page";
import Link from "next/link";

export const metadata = { title: "About" };

export default function AboutPage() {
  return (
    <LegalPage title="About MedInsight">
      <p>
        MedInsight is an international digital publication focused on healthcare while covering
        related news and information across research, policy, technology, business, and society.
      </p>
      <p>
        We prioritize attribution, editorial accountability, and clear separation between news,
        education, and medical advice. See our{" "}
        <Link href="/editorial-policy">Editorial Policy</Link> and{" "}
        <Link href="/ai-usage-policy">AI Usage Policy</Link>.
      </p>
      <p>
        Contact: <Link href="/contact">Contact page</Link> · Advertise:{" "}
        <Link href="/advertise">Advertise</Link>
      </p>
    </LegalPage>
  );
}

import { LegalPage } from "@/components/marketing/legal-page";
import Link from "next/link";

export const metadata = { title: "About" };

export default function AboutPage() {
  return (
    <LegalPage title="About Habari Mali">
      <p>
        Habari Mali is a digital publication focused on property news, investment, and business
        coverage across Kenya, East Africa, and global markets. In Swahili, <em>habari mali</em>{" "}
        speaks to news about wealth, assets, and enterprise.
      </p>
      <p>
        Coverage spans Kenya, East Africa and international markets. See our{" "}
        <Link href="/editorial-policy">Editorial Policy</Link>.
      </p>
      <p>
        Contact: <Link href="/contact">Contact page</Link> · Advertise:{" "}
        <Link href="/advertise">Advertise</Link>
      </p>
    </LegalPage>
  );
}

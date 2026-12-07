import Link from "next/link";
import { LeadForm } from "@/components/marketing/lead-form";

export const metadata = {
  title: "Work with Habari Mali",
  description:
    "Advertise, sponsor a desk or tell the Habari Mali business desk what your company needs.",
};

export default function BusinessEnquiryPage() {
  return (
    <div className="container-site py-12 max-w-3xl">
      <div className="eyebrow text-accent">Business desk</div>
      <h1 className="mt-3 font-[family-name:var(--font-display)] text-5xl leading-tight">
        Work with Habari Mali.
      </h1>
      <p className="mt-4 text-muted leading-relaxed max-w-2xl">
        Advertising, sponsorship, business services or a partnership — tell us what you need and
        the desk will come back to you.
      </p>

      <div className="mt-8 border border-line bg-paper p-6 md:p-8">
        <LeadForm kind="BUSINESS" />
      </div>

      <p className="mt-4 text-xs text-muted leading-relaxed">
        Your details are used only to respond to this enquiry and are not sold. Read our{" "}
        <Link href="/privacy" className="underline">
          Privacy Policy
        </Link>
        . For rate cards, see{" "}
        <Link href="/advertise" className="underline">
          Advertise with Habari Mali
        </Link>
        .
      </p>
    </div>
  );
}

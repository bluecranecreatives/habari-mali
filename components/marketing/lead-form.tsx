"use client";

import { useState } from "react";
import Link from "next/link";

export type LeadKind = "PROPERTY" | "BUSINESS" | "ADVERTISE";

type IntentOption = { value: string; label: string };

const CONFIG: Record<
  LeadKind,
  {
    heading: string;
    intro: string;
    submitLabel: string;
    intents: IntentOption[];
    showCompany: boolean;
    showLocation: boolean;
    budgetLabel: string;
    budgetPlaceholder: string;
    messageLabel: string;
    messagePlaceholder: string;
  }
> = {
  PROPERTY: {
    heading: "Tell us what you're looking for",
    intro:
      "Buying, renting, investing or listing — send the details and the property desk will follow up.",
    submitLabel: "Send enquiry",
    intents: [
      { value: "BUY", label: "Buying" },
      { value: "RENT", label: "Renting" },
      { value: "INVEST", label: "Investing" },
      { value: "LIST", label: "Listing a property" },
      { value: "OTHER", label: "Something else" },
    ],
    showCompany: false,
    showLocation: true,
    budgetLabel: "Budget or price range",
    budgetPlaceholder: "e.g. KES 8M or KES 80,000/month",
    messageLabel: "What are you looking for?",
    messagePlaceholder: "Area, property type, timeline — anything useful.",
  },
  BUSINESS: {
    heading: "What does your business need?",
    intro:
      "Advertising, business services or a partnership — tell us what you need and the desk will reply.",
    submitLabel: "Send enquiry",
    intents: [
      { value: "ADVERTISE", label: "Advertising or sponsorship" },
      { value: "SERVICES", label: "Business services" },
      { value: "FINANCE", label: "Finance or insurance" },
      { value: "PARTNER", label: "Partnership" },
      { value: "OTHER", label: "Something else" },
    ],
    showCompany: true,
    showLocation: false,
    budgetLabel: "Monthly budget",
    budgetPlaceholder: "e.g. KES 150,000",
    messageLabel: "What does your business need?",
    messagePlaceholder: "A short description of the business and what would help.",
  },
  ADVERTISE: {
    heading: "Plan a campaign",
    intro: "Tell us your goals and the team will come back with availability and a quote.",
    submitLabel: "Request rates",
    intents: [
      { value: "DISPLAY", label: "Homepage / display" },
      { value: "SPONSORED", label: "Sponsored article" },
      { value: "NEWSLETTER", label: "Newsletter" },
      { value: "LEADS", label: "Lead generation" },
      { value: "CUSTOM", label: "Custom package" },
    ],
    showCompany: true,
    showLocation: false,
    budgetLabel: "Campaign budget",
    budgetPlaceholder: "e.g. USD 2,500",
    messageLabel: "Goals, dates and markets",
    messagePlaceholder: "What you are promoting, when, and where the audience is.",
  },
};

const inputClass =
  "w-full border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-teal";
const labelClass = "block text-[0.68rem] uppercase tracking-[0.14em] text-muted mb-1";

export function LeadForm({
  kind,
  compact = false,
  sourcePath,
  sourceTitle,
  heading,
  intro,
  submitLabel,
}: {
  kind: LeadKind;
  compact?: boolean;
  sourcePath?: string;
  sourceTitle?: string;
  heading?: string;
  intro?: string;
  submitLabel?: string;
}) {
  const config = CONFIG[kind];
  const [status, setStatus] = useState<"idle" | "sending" | "ok" | "error">("idle");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("sending");
    setError("");
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          kind,
          consent: data.consent === "on",
          sourcePath: sourcePath || "",
          sourceTitle: sourceTitle || "",
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Could not send the enquiry. Please try again.");
      setStatus("ok");
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Could not send the enquiry.");
    }
  }

  if (status === "ok") {
    return (
      <div role="status" className="border border-line bg-paper p-5">
        <div className="eyebrow text-accent">Received</div>
        <p className="mt-2 font-[family-name:var(--font-display)] text-xl">Enquiry received.</p>
        <p className="mt-2 text-sm text-muted leading-relaxed">
          {kind === "ADVERTISE"
            ? "The team will reply with availability and a quote."
            : "We'll be in touch at the email you gave."}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <h3 className="font-[family-name:var(--font-display)] text-2xl">
          {heading || config.heading}
        </h3>
        <p className="mt-1 text-sm text-muted leading-relaxed">{intro || config.intro}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className={labelClass} htmlFor={`${kind}-name`}>
            Name <span className="text-accent">*</span>
          </label>
          <input id={`${kind}-name`} name="name" required minLength={2} maxLength={80} className={inputClass} />
        </div>
        <div>
          <label className={labelClass} htmlFor={`${kind}-email`}>
            Email <span className="text-accent">*</span>
          </label>
          <input id={`${kind}-email`} name="email" type="email" required maxLength={160} className={inputClass} />
        </div>
        <div>
          <label className={labelClass} htmlFor={`${kind}-phone`}>
            Phone
          </label>
          <input id={`${kind}-phone`} name="phone" type="tel" maxLength={30} className={inputClass} />
        </div>
        <div>
          <label className={labelClass} htmlFor={`${kind}-intent`}>
            {kind === "PROPERTY" ? "Looking to" : kind === "BUSINESS" ? "Enquiry type" : "Format"}
          </label>
          <select
            id={`${kind}-intent`}
            name="intent"
            required={kind === "PROPERTY" || kind === "BUSINESS"}
            className={inputClass}
            defaultValue=""
          >
            <option value="">Select…</option>
            {config.intents.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        {!compact && config.showCompany && (
          <div>
            <label className={labelClass} htmlFor={`${kind}-company`}>
              Company {kind === "ADVERTISE" && <span className="text-accent">*</span>}
            </label>
            <input
              id={`${kind}-company`}
              name="company"
              required={kind === "ADVERTISE"}
              maxLength={120}
              className={inputClass}
            />
          </div>
        )}
        {!compact && config.showLocation && (
          <div>
            <label className={labelClass} htmlFor={`${kind}-location`}>
              Location or area
            </label>
            <input id={`${kind}-location`} name="location" maxLength={120} className={inputClass} />
          </div>
        )}
        {!compact && (
          <div className={config.showCompany || config.showLocation ? "" : "sm:col-span-2"}>
            <label className={labelClass} htmlFor={`${kind}-budget`}>
              {config.budgetLabel}
            </label>
            <input
              id={`${kind}-budget`}
              name="budget"
              maxLength={80}
              placeholder={config.budgetPlaceholder}
              className={inputClass}
            />
          </div>
        )}
      </div>

      <div>
        <label className={labelClass} htmlFor={`${kind}-message`}>
          {config.messageLabel}
        </label>
        <textarea
          id={`${kind}-message`}
          name="message"
          rows={compact ? 3 : 5}
          maxLength={1500}
          placeholder={config.messagePlaceholder}
          className={`${inputClass} resize-y`}
        />
      </div>

      <div className="absolute -left-[9999px]" aria-hidden="true">
        <label htmlFor={`${kind}-website`}>Website</label>
        <input id={`${kind}-website`} name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <label className="flex items-start gap-2 text-xs text-muted leading-relaxed">
        <input type="checkbox" name="consent" required className="mt-0.5 accent-[var(--accent)]" />
        <span>
          I agree to be contacted about this enquiry. See our{" "}
          <Link href="/privacy" className="underline">
            Privacy Policy
          </Link>
          .
        </span>
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={status === "sending"}
          className="bg-accent text-paper px-5 py-2.5 text-xs uppercase tracking-[0.14em] hover:opacity-90 disabled:opacity-60"
        >
          {status === "sending" ? "Sending…" : submitLabel || config.submitLabel}
        </button>
        {status === "error" && (
          <p role="alert" className="text-xs text-danger">
            {error}
          </p>
        )}
      </div>
    </form>
  );
}

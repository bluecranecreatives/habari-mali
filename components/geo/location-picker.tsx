"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { GEO_REGIONS, COUNTRY_NAMES } from "@/lib/geo/regions";

export function LocationPicker({
  currentLabel,
  compact,
}: {
  currentLabel: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  async function setLoc(payload: Record<string, unknown>) {
    await fetch("/api/location", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    startTransition(() => {
      setOpen(false);
      router.refresh();
    });
  }

  const countries = Object.entries(COUNTRY_NAMES).sort((a, b) => a[1].localeCompare(b[1]));

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={
          compact
            ? "text-muted hover:text-ink text-sm"
            : "border border-line px-2 py-1 text-xs uppercase tracking-wider hover:border-teal"
        }
      >
        {pending ? "Updating…" : currentLabel}
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-2 z-50 w-[min(92vw,22rem)] border border-line bg-paper shadow-lg p-3 text-left">
          <div className="text-[0.65rem] uppercase tracking-wider text-muted mb-2">
            Your news location
          </div>
          <p className="text-xs text-muted mb-3">
            We show international coverage plus stories targeted to your country or region.
          </p>
          <button
            type="button"
            className="w-full text-left text-sm border border-line px-2 py-1.5 mb-2 hover:border-teal"
            onClick={() => setLoc({ international: true })}
          >
            International (worldwide)
          </button>
          <label className="block text-xs text-muted mb-1">Country</label>
          <select
            className="w-full border border-line px-2 py-1.5 text-sm mb-3"
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) setLoc({ country: e.target.value });
            }}
          >
            <option value="">Select country…</option>
            {countries.map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
          <label className="block text-xs text-muted mb-1">Or region</label>
          <select
            className="w-full border border-line px-2 py-1.5 text-sm"
            defaultValue=""
            onChange={(e) => {
              const slug = e.target.value;
              if (!slug) return;
              const region = GEO_REGIONS.find((r) => r.slug === slug);
              setLoc({
                region: slug,
                country: region?.countries[0] || null,
              });
            }}
          >
            <option value="">Select region…</option>
            {GEO_REGIONS.map((r) => (
              <option key={r.slug} value={r.slug}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}

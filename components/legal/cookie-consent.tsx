"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const KEY = "mi_cookie_consent";

export function CookieConsent() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(KEY)) setOpen(true);
    } catch {
      setOpen(true);
    }
  }, []);

  if (!open) return null;

  function accept(analytics: boolean) {
    try {
      localStorage.setItem(KEY, analytics ? "all" : "essential");
    } catch {
      /* ignore */
    }
    setOpen(false);
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-paper/95 backdrop-blur-sm p-4 shadow-[0_-8px_30px_rgba(0,0,0,0.08)]">
      <div className="container-site flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <p className="text-sm text-ink/85 max-w-2xl leading-relaxed">
          We use essential cookies for security and your edition preference. Optional analytics help
          improve Habari Mali. See our{" "}
          <Link href="/cookies" className="underline text-teal-deep">
            Cookie Policy
          </Link>
          .
        </p>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => accept(false)}
            className="border border-line px-3 py-2 text-xs uppercase tracking-wider"
          >
            Essential only
          </button>
          <button
            type="button"
            onClick={() => accept(true)}
            className="bg-ink text-paper px-3 py-2 text-xs uppercase tracking-wider"
          >
            Accept analytics
          </button>
        </div>
      </div>
    </div>
  );
}

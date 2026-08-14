"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[Habari Mali]", error);
  }, [error]);

  return (
    <div className="container-site py-24 max-w-xl">
      <h1 className="font-[family-name:var(--font-display)] text-4xl">Something went wrong</h1>
      <p className="mt-4 text-muted leading-relaxed">
        An unexpected error occurred. You can try again, or return to the homepage.
      </p>
      {error.digest ? (
        <p className="mt-2 text-xs text-muted">Reference: {error.digest}</p>
      ) : null}
      <div className="mt-8 flex gap-3">
        <button
          type="button"
          onClick={reset}
          className="bg-ink text-paper px-4 py-2 text-sm uppercase tracking-wider"
        >
          Try again
        </button>
        <Link href="/" className="border border-line px-4 py-2 text-sm uppercase tracking-wider">
          Home
        </Link>
      </div>
    </div>
  );
}

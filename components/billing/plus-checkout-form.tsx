"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function PlusCheckoutForm({ stubHint }: { stubHint?: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError("");
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error || "Checkout failed");
        setPending(false);
        return;
      }
      window.location.href = data.url;
    } catch {
      setError("Network error");
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <label className="block text-sm">
        Email for your Plus membership
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1 w-full border border-line px-3 py-2 bg-paper"
          placeholder="you@example.com"
        />
      </label>
      {stubHint ? (
        <p className="text-xs text-muted">
          Stripe isn’t configured yet — checkout will activate a local Plus membership for testing.
        </p>
      ) : null}
      {error ? <p className="text-sm text-[var(--danger)]">{error}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="bg-accent text-paper px-5 py-2.5 text-xs uppercase tracking-wider disabled:opacity-60"
      >
        {pending ? "Starting…" : "Become a Plus member"}
      </button>
      <button
        type="button"
        className="ml-2 text-xs text-muted underline"
        onClick={() => router.push("/newsletter")}
      >
        Or free newsletter
      </button>
    </form>
  );
}

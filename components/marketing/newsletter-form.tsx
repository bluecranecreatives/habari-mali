"use client";

import { useState } from "react";

export function NewsletterForm({ topics = [] as string[] }: { topics?: string[] }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, topics }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      setStatus("ok");
      setMessage("You are subscribed. Welcome to Habari Mali.");
      setEmail("");
    } catch (err) {
      setStatus("error");
      setMessage(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col sm:flex-row gap-2">
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@example.com"
        className="flex-1 border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-teal"
      />
      <button
        type="submit"
        disabled={status === "loading"}
        className="bg-teal text-paper px-4 py-2 text-xs uppercase tracking-wider hover:bg-teal-deep disabled:opacity-60"
      >
        {status === "loading" ? "Joining…" : "Subscribe"}
      </button>
      {message && (
        <p className={`text-xs sm:col-span-2 ${status === "error" ? "text-danger" : "text-teal-deep"}`}>
          {message}
        </p>
      )}
    </form>
  );
}

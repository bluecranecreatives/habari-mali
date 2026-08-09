"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { useSearchParams } from "next/navigation";

export default function AdminLoginPage() {
  const sp = useSearchParams();
  const [email, setEmail] = useState("admin@medinsight.news");
  const [password, setPassword] = useState("admin123!");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await signIn("credentials", {
      email,
      password,
      redirect: false,
      callbackUrl: sp.get("callbackUrl") || "/admin",
    });
    setLoading(false);
    if (res?.error) {
      setError("Invalid credentials");
      return;
    }
    window.location.href = res?.url || "/admin";
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <form onSubmit={onSubmit} className="w-full max-w-md border border-line bg-paper p-8 shadow-sm">
        <div className="font-[family-name:var(--font-display)] text-3xl">MedInsight</div>
        <p className="text-sm text-muted mt-1 mb-6">Newsroom sign in</p>
        {sp.get("error") === "forbidden" && (
          <p className="text-sm text-danger mb-3">You do not have admin access.</p>
        )}
        {error && <p className="text-sm text-danger mb-3">{error}</p>}
        <label className="block text-xs uppercase tracking-wider text-muted mb-1">Email</label>
        <input
          className="w-full border border-line px-3 py-2 mb-4"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          type="email"
          required
        />
        <label className="block text-xs uppercase tracking-wider text-muted mb-1">Password</label>
        <input
          className="w-full border border-line px-3 py-2 mb-6"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          type="password"
          required
        />
        <button
          disabled={loading}
          className="w-full bg-teal text-paper py-2 text-xs uppercase tracking-wider hover:bg-teal-deep"
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}

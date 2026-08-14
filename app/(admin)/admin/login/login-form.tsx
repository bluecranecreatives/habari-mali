"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";

/**
 * Login without next-auth/react SessionProvider — avoids CLIENT_FETCH_ERROR
 * from background /api/auth/session polls on public/admin pages.
 */
export default function AdminLoginPage() {
  const sp = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const csrfRes = await fetch("/api/auth/csrf");
      if (!csrfRes.ok) throw new Error("csrf");
      const { csrfToken } = (await csrfRes.json()) as { csrfToken?: string };
      if (!csrfToken) throw new Error("csrf");

      const body = new URLSearchParams({
        csrfToken,
        email,
        password,
        callbackUrl: sp.get("callbackUrl") || "/admin",
        json: "true",
      });

      const res = await fetch("/api/auth/callback/credentials", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
        redirect: "manual",
      });

      // NextAuth returns 200 with URL, or redirect
      if (res.status === 200) {
        const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
        if (data.error) {
          setError("Invalid credentials");
          setLoading(false);
          return;
        }
        window.location.href = data.url || sp.get("callbackUrl") || "/admin";
        return;
      }

      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get("Location") || "/admin";
        window.location.href = loc;
        return;
      }

      setError("Invalid credentials");
    } catch {
      setError("Sign-in failed — is the server running?");
    }
    setLoading(false);
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <form onSubmit={onSubmit} className="w-full max-w-md border border-line bg-paper p-8 shadow-sm">
        <div className="font-[family-name:var(--font-display)] text-3xl">Habari Mali</div>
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

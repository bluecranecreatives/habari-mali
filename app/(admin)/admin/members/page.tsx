import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { isStripeConfigured } from "@/lib/billing/stripe";
import { PLUS_PLAN } from "@/lib/billing/plan";

export default async function AdminMembersPage() {
  await requirePermission("settings.manage");
  const [members, stripeReady] = await Promise.all([
    prisma.membership.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
    isStripeConfigured(),
  ]);

  const active = members.filter((m) => m.status === "active" || m.status === "trialing").length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-4xl">Plus members</h1>
        <p className="text-sm text-muted mt-2">
          {PLUS_PLAN.name} · {PLUS_PLAN.priceLabel}/{PLUS_PLAN.intervalLabel} · {active} active
        </p>
        <p className="text-xs text-muted mt-2">
          Stripe: {stripeReady ? "configured" : "not configured (stub checkout active)"} · Add keys in{" "}
          <Link href="/admin/integrations" className="text-teal-deep underline">
            Integrations → Billing
          </Link>
        </p>
      </div>

      <div className="border border-line bg-paper overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase tracking-wider text-muted">
              <th className="p-3">Email</th>
              <th className="p-3">Status</th>
              <th className="p-3">Period end</th>
              <th className="p-3">Stripe sub</th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id} className="border-b border-line last:border-0">
                <td className="p-3">{m.email}</td>
                <td className="p-3">{m.status}</td>
                <td className="p-3">
                  {m.currentPeriodEnd ? m.currentPeriodEnd.toLocaleDateString() : "—"}
                </td>
                <td className="p-3 text-xs text-muted break-all">
                  {m.stripeSubscriptionId || "stub/local"}
                </td>
              </tr>
            ))}
            {!members.length && (
              <tr>
                <td colSpan={4} className="p-4 text-muted">
                  No members yet. Public page: <Link href="/plus" className="underline">/plus</Link>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

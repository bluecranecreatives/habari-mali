import Link from "next/link";
import { getSession } from "@/lib/auth/session";

const nav = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/articles", label: "Articles" },
  { href: "/admin/queue", label: "Needs review" },
  { href: "/admin/sources", label: "APIs & Sources" },
  { href: "/admin/integrations", label: "Integrations" },
  { href: "/admin/media", label: "Media" },
  { href: "/admin/social", label: "Social" },
  { href: "/admin/studio", label: "Content Studio" },
  { href: "/admin/fiction", label: "AI Fiction" },
  { href: "/admin/members", label: "Plus members" },
  { href: "/admin/newsletters", label: "Newsletters" },
  { href: "/admin/ads", label: "Ads" },
  { href: "/admin/leads", label: "Leads" },
  { href: "/admin/ads/earnings", label: "Ad earnings" },
  { href: "/admin/ads/partners", label: "Ad partners" },
  { href: "/admin/analytics", label: "Analytics" },
  { href: "/admin/directory", label: "Directory" },
  { href: "/admin/settings", label: "Settings" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  const isLogin = !session;

  return (
    <div className="min-h-screen bg-[#f3efe8] text-ink font-[family-name:var(--font-body)]">
      {session && (
        <div className="border-b border-line bg-ink text-paper">
          <div className="mx-auto max-w-7xl px-4 py-3 flex items-center justify-between gap-4">
            <div>
              <Link href="/admin" className="font-[family-name:var(--font-display)] text-xl">
                Habari Mali Newsroom
              </Link>
              <div className="text-[0.65rem] uppercase tracking-[0.14em] text-paper/55">
                CMS · {(session.user as { roles?: string[] }).roles?.join(", ")}
              </div>
            </div>
            <div className="flex items-center gap-4 text-sm">
              <Link href="/" className="text-paper/70 hover:text-paper">
                View site
              </Link>
              <Link href="/api/auth/signout" className="text-paper/70 hover:text-paper">
                Sign out
              </Link>
            </div>
          </div>
          <nav className="mx-auto max-w-7xl px-4 overflow-x-auto">
            <ul className="flex gap-4 py-2 text-xs uppercase tracking-wider whitespace-nowrap">
              {nav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-paper/75 hover:text-paper">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      )}
      <div className={isLogin && !session ? "" : "mx-auto max-w-7xl px-4 py-8"}>{children}</div>
    </div>
  );
}

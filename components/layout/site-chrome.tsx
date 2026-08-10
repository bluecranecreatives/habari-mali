import Link from "next/link";
import { prisma } from "@/lib/db";
import { AutoLocate } from "@/components/geo/auto-locate";
import { LocationPicker } from "@/components/geo/location-picker";
import { getReaderLocation, needsAutoLocate } from "@/lib/geo/location";
import { getReaderMembership } from "@/lib/billing/membership";

const staticLinks = [
  { href: "/news", label: "News" },
  { href: "/blog", label: "Blog" },
  { href: "/category/healthcare", label: "Healthcare" },
  { href: "/category/medical-research", label: "Research" },
  { href: "/category/ai-healthcare", label: "AI & Health" },
  { href: "/category/wellness", label: "Wellness" },
  { href: "/category/business", label: "Business" },
  { href: "/directory", label: "Directory" },
  { href: "/newsletter", label: "Newsletter" },
];

export async function SiteHeader() {
  const [loc, member] = await Promise.all([getReaderLocation(), getReaderMembership()]);
  let categories: { slug: string; name: string }[] = [];
  try {
    categories = await prisma.category.findMany({
      where: { parentId: null, slug: { not: "blog" } },
      orderBy: { sortOrder: "asc" },
      take: 6,
      select: { slug: true, name: true },
    });
  } catch {
    categories = [];
  }

  const nav = [
    { href: "/news", label: "News" },
    { href: "/blog", label: "Blog" },
    ...(categories.length
      ? categories.map((c) => ({ href: `/category/${c.slug}`, label: c.name }))
      : staticLinks.filter((l) => l.href !== "/news" && l.href !== "/blog")),
  ];

  return (
    <header className="border-b border-line bg-paper/90 backdrop-blur-sm sticky top-0 z-40">
      <AutoLocate enabled={needsAutoLocate(loc)} />
      <div className="container-site py-3 flex items-center justify-between gap-4">
        <Link href="/" className="group">
          <div className="font-[family-name:var(--font-display)] text-2xl md:text-3xl tracking-tight text-ink">
            MedInsight
          </div>
          <div className="text-[0.65rem] uppercase tracking-[0.18em] text-muted group-hover:text-teal-deep transition-colors">
            News · Insights · Fiction
          </div>
        </Link>
        <div className="flex items-center gap-3 text-sm font-[family-name:var(--font-body)]">
          <LocationPicker currentLabel={loc.label} compact />
          {member.isPlus ? (
            <Link href="/plus" className="text-accent text-xs uppercase tracking-wider" title="MedInsight Plus">
              Plus
            </Link>
          ) : (
            <Link href="/plus" className="text-muted hover:text-ink text-xs uppercase tracking-wider">
              Plus
            </Link>
          )}
          <Link href="/search" className="text-muted hover:text-ink">
            Search
          </Link>
          <Link
            href="/newsletter"
            className="hidden sm:inline-flex bg-teal text-paper px-3 py-1.5 text-xs uppercase tracking-wider hover:bg-teal-deep transition-colors"
          >
            Subscribe
          </Link>
        </div>
      </div>
      <nav className="border-t border-line overflow-x-auto">
        <ul className="container-site flex gap-5 py-2 text-[0.78rem] uppercase tracking-[0.12em] font-[family-name:var(--font-body)] whitespace-nowrap">
          {nav.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="text-ink-soft hover:text-teal-deep">
                {item.label}
              </Link>
            </li>
          ))}
          <li>
            <Link href="/about" className="text-muted hover:text-ink">
              About
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line bg-ink text-paper">
      <div className="container-site py-12 grid gap-8 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="font-[family-name:var(--font-display)] text-3xl">MedInsight</div>
          <p className="mt-3 max-w-md text-sm text-paper/75 leading-relaxed">
            An international digital publication focused on healthcare, medical research, policy,
            and related news—built for clarity, attribution, and editorial accountability.
          </p>
        </div>
        <div>
          <div className="eyebrow text-paper/60">Sections</div>
          <ul className="mt-3 space-y-2 text-sm text-paper/85">
            <li><Link href="/news">News</Link></li>
            <li><Link href="/blog">Blog</Link></li>
            <li><Link href="/category/healthcare">Healthcare</Link></li>
            <li><Link href="/category/medical-research">Research</Link></li>
            <li><Link href="/newsletter">Newsletter</Link></li>
            <li><Link href="/plus">MedInsight Plus</Link></li>
            <li><Link href="/directory">Directory</Link></li>
          </ul>
        </div>
        <div>
          <div className="eyebrow text-paper/60">Trust</div>
          <ul className="mt-3 space-y-2 text-sm text-paper/85">
            <li><Link href="/editorial-policy">Editorial Policy</Link></li>
            <li><Link href="/ai-usage-policy">AI Usage Policy</Link></li>
            <li><Link href="/corrections-policy">Corrections</Link></li>
            <li><Link href="/medical-disclaimer">Medical Disclaimer</Link></li>
            <li><Link href="/privacy">Privacy</Link></li>
            <li><Link href="/terms">Terms</Link></li>
            <li><Link href="/cookies">Cookies</Link></li>
            <li><Link href="/contact">Contact</Link></li>
            <li><Link href="/advertise">Advertise</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-paper/15">
        <div className="container-site py-4 text-xs text-paper/55 flex flex-wrap gap-3 justify-between">
          <span>© {new Date().getFullYear()} MedInsight. medinsight.news</span>
          <span>News and education — not medical advice.</span>
        </div>
      </div>
    </footer>
  );
}

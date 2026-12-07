import Link from "next/link";
import { prisma } from "@/lib/db";
import { AutoLocate } from "@/components/geo/auto-locate";
import { LocationPicker } from "@/components/geo/location-picker";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { Button } from "@/components/ui/button";
import { getReaderLocation, needsAutoLocate } from "@/lib/geo/location";
import { SITE_DOMAIN } from "@/lib/brand";
import { getReaderMembership } from "@/lib/billing/membership";

const staticLinks = [
  { href: "/news", label: "News" },
  { href: "/blog", label: "Blog" },
  { href: "/directory", label: "Directory" },
  { href: "/newsletter", label: "Newsletter" },
];

export async function SiteHeader() {
  const [loc, member] = await Promise.all([getReaderLocation(), getReaderMembership()]);
  let categories: { slug: string; name: string }[] = [];
  try {
    categories = await prisma.category.findMany({
      where: {
        parentId: null,
        slug: { notIn: ["blog", "news"] },
        articles: { some: { editorialStatus: "PUBLISHED" } },
      },
      orderBy: { sortOrder: "asc" },
      take: 6,
      select: { slug: true, name: true },
    });
  } catch {
    categories = [];
  }

  let hasBlog = true;
  try {
    hasBlog = (await prisma.article.count({
      where: {
        editorialStatus: "PUBLISHED",
        OR: [
          { isFiction: true },
          { contentType: { in: ["EXPLAINER", "EDUCATIONAL"] } },
          { category: { slug: { in: ["blog", "explainers"] } } },
        ],
      },
    })) > 0;
  } catch {
    hasBlog = false;
  }

  const seenLabels = new Set<string>();
  const nav = [
    { href: "/news", label: "News" },
    { href: "/blog", label: "Blog" },
    ...(categories.length
      ? categories.map((c) => ({ href: `/category/${c.slug}`, label: c.name }))
      : staticLinks),
  ].filter((item) => {
    const key = item.label.trim().toLowerCase();
    if (seenLabels.has(key)) return false;
    seenLabels.add(key);
    return true;
  });
  const visibleNav = nav.filter((item) => item.href !== "/blog" || hasBlog);
  const menuItems = [
    ...visibleNav,
    { href: "/search", label: "Search" },
    { href: "/plus", label: "Habari Mali Plus" },
    { href: "/about", label: "About" },
  ];

  return (
    <header className="border-b border-line bg-paper/90 backdrop-blur-sm sticky top-0 z-40">
      <AutoLocate enabled={needsAutoLocate(loc)} />
      <div className="container-site py-3 flex items-center justify-between gap-4">
        <Link href="/" className="group flex items-center gap-3">
          <img
            src="/icons/icon.svg?v=2"
            alt=""
            width={44}
            height={44}
            aria-hidden="true"
            className="h-10 w-10 md:h-11 md:w-11 shrink-0"
          />
          <div>
            <img src="/brand/wordmark.svg?v=3" alt="Habari Mali" className="h-[19px] md:h-[22px] w-auto" />
            <div className="mt-1 hidden sm:block text-[0.6rem] uppercase tracking-[0.16em] text-muted group-hover:text-teal-deep transition-colors">
              Habari Kwa Wakati
            </div>
          </div>
        </Link>
        <div className="flex items-center gap-3 text-sm font-[family-name:var(--font-body)]">
          <LocationPicker currentLabel={loc.label} compact />
          {member.isPlus ? (
            <Link href="/plus" className="text-accent text-xs uppercase tracking-wider" title="Habari Mali Plus">
              Plus
            </Link>
          ) : (
            <Link href="/plus" className="text-muted hover:text-ink text-xs uppercase tracking-wider">
              Plus
            </Link>
          )}
          <Link href="/search" className="hidden sm:block text-muted hover:text-ink">
            Search
          </Link>
          <Button asChild size="sm" className="hidden sm:inline-flex h-auto rounded-none bg-teal text-paper px-3 py-1.5 text-xs uppercase tracking-wider hover:bg-teal-deep">
            <Link href="/newsletter">Subscribe</Link>
          </Button>
          <MobileMenu items={menuItems} label="Habari Mali" />
        </div>
      </div>
      <nav className="border-t border-line overflow-x-auto">
        <ul className="container-site flex gap-5 py-2 text-[0.78rem] uppercase tracking-[0.12em] font-[family-name:var(--font-body)] whitespace-nowrap">
          {visibleNav.map((item) => (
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

async function getFooterLinks() {
  let categories: { slug: string; name: string }[] = [];
  let hasBlog = false;
  try {
    categories = await prisma.category.findMany({
      where: {
        parentId: null,
        slug: { notIn: ["blog", "news"] },
        articles: { some: { editorialStatus: "PUBLISHED" } },
      },
      orderBy: { sortOrder: "asc" },
      take: 5,
      select: { slug: true, name: true },
    });
    hasBlog = (await prisma.article.count({
      where: {
        editorialStatus: "PUBLISHED",
        OR: [
          { isFiction: true },
          { contentType: { in: ["EXPLAINER", "EDUCATIONAL"] } },
          { category: { slug: { in: ["blog", "explainers"] } } },
        ],
      },
    })) > 0;
  } catch {
    categories = [];
  }
  return [
    { href: "/news", label: "News" },
    ...(hasBlog ? [{ href: "/blog", label: "Blog" }] : []),
    ...categories.map((c) => ({ href: `/category/${c.slug}`, label: c.name })),
    { href: "/newsletter", label: "Newsletter" },
    { href: "/directory", label: "Directory" },
  ];
}

export async function SiteFooter() {
  const footerLinks = await getFooterLinks();
  return (
    <footer className="mt-16 border-t border-line bg-ink text-paper">
      <div className="container-site py-12 grid gap-8 md:grid-cols-4">
        <div className="md:col-span-2">
          <img src="/brand/logo-horizontal-inverse.svg?v=3" alt="Habari Mali" className="h-10 w-auto" />
          <div className="mt-3 text-[0.65rem] uppercase tracking-[0.18em] text-paper/60">
            Habari Kwa Wakati
          </div>
          <p className="mt-3 max-w-md text-sm text-paper/75 leading-relaxed">
            Property, investment and business news for Kenya, East Africa and global markets.
          </p>
        </div>
        <div>
          <div className="eyebrow text-paper/60">Sections</div>
          <ul className="mt-3 space-y-2 text-sm text-paper/85">
            {footerLinks.map((l) => (
              <li key={l.href}><Link href={l.href}>{l.label}</Link></li>
            ))}
            <li><Link href="/plus">Habari Mali Plus</Link></li>
          </ul>
        </div>
        <div>
          <div className="eyebrow text-paper/60">Trust</div>
          <ul className="mt-3 space-y-2 text-sm text-paper/85">
            <li><Link href="/editorial-policy">Editorial Policy</Link></li>
            <li><Link href="/ai-usage-policy">AI Usage Policy</Link></li>
            <li><Link href="/corrections-policy">Corrections</Link></li>
            <li><Link href="/investment-disclaimer">Investment Disclaimer</Link></li>
            <li><Link href="/privacy">Privacy</Link></li>
            <li><Link href="/terms">Terms</Link></li>
            <li><Link href="/cookies">Cookies</Link></li>
            <li><Link href="/contact">Contact</Link></li>
            <li><Link href="/business-enquiry">Business enquiry</Link></li>
            <li><Link href="/advertise">Advertise</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-paper/15">
        <div className="container-site py-4 text-xs text-paper/55 flex flex-wrap gap-3 justify-between">
          <span>© {new Date().getFullYear()} Habari Mali. {SITE_DOMAIN}</span>
        </div>
      </div>
    </footer>
  );
}

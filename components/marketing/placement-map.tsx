type PlacementMapProps = {
  domain: string;
};

function BrowserFrame({
  domain,
  children,
}: {
  domain: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-full flex-col overflow-hidden border border-line bg-paper">
      <div className="flex items-center gap-1.5 border-b border-line bg-paper-deep/60 px-2 py-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-line" />
        <span className="h-1.5 w-1.5 rounded-full bg-line" />
        <span className="h-1.5 w-1.5 rounded-full bg-line" />
        <span className="ml-1 flex-1 truncate border border-line bg-paper px-2 py-0.5 text-[0.5rem] text-muted">
          {domain}
        </span>
      </div>
      <div className="min-h-0 flex-1">{children}</div>
    </div>
  );
}

function HomepageMock({ domain }: { domain: string }) {
  return (
    <BrowserFrame domain={domain}>
      <div className="flex h-full flex-col p-2.5">
        <div className="flex items-center justify-between">
          <div className="h-1.5 w-12 bg-ink/80" />
          <div className="flex gap-1">
            <span className="h-1 w-4 bg-line" />
            <span className="h-1 w-4 bg-line" />
            <span className="h-1 w-4 bg-line" />
          </div>
        </div>
        <div className="mt-2 border border-accent bg-accent/15 px-2 py-2 text-center">
          <div className="text-[0.45rem] uppercase tracking-[0.18em] text-accent">Advertisement</div>
          <div className="mt-0.5 text-[0.55rem] font-medium">Your brand · leaderboard</div>
        </div>
        <div className="mt-2 grid flex-1 grid-cols-[1.7fr_1fr] gap-2">
          <div>
            <div className="h-2 w-full bg-ink/80" />
            <div className="mt-1 h-2 w-4/5 bg-ink/55" />
            <div className="mt-2 h-14 border border-line bg-paper-deep" />
            <div className="mt-1.5 h-1 w-full bg-line" />
            <div className="mt-1 h-1 w-3/4 bg-line" />
          </div>
          <div className="space-y-1">
            <div className="h-1 w-10 bg-ink/60" />
            <div className="h-1 w-full bg-line" />
            <div className="h-1 w-5/6 bg-line" />
            <div className="mt-1.5 border border-accent bg-accent/10 px-1 py-2 text-center text-[0.4rem] uppercase tracking-wider text-accent">
              Sidebar
            </div>
          </div>
        </div>
      </div>
    </BrowserFrame>
  );
}

function ArticleMock({ domain }: { domain: string }) {
  return (
    <BrowserFrame domain={domain}>
      <div className="flex h-full flex-col p-2.5">
        <div className="h-1 w-10 bg-accent/70" />
        <div className="mt-1.5 h-2 w-full bg-ink/80" />
        <div className="mt-1 h-2 w-2/3 bg-ink/70" />
        <div className="mt-2 h-10 border border-line bg-paper-deep" />
        <div className="mt-2 space-y-1">
          <div className="h-1 w-full bg-line" />
          <div className="h-1 w-full bg-line" />
          <div className="h-1 w-4/5 bg-line" />
        </div>
        <div className="my-2 border border-accent bg-accent/15 px-2 py-2 text-center">
          <div className="text-[0.45rem] uppercase tracking-[0.18em] text-accent">Native unit</div>
          <div className="mt-0.5 text-[0.55rem] font-medium">Your brand, in the story</div>
        </div>
        <div className="space-y-1">
          <div className="h-1 w-full bg-line" />
          <div className="h-1 w-3/4 bg-line" />
        </div>
      </div>
    </BrowserFrame>
  );
}

function CategoryMock({ domain }: { domain: string }) {
  return (
    <BrowserFrame domain={domain}>
      <div className="flex h-full flex-col p-2.5">
        <div className="flex items-center justify-between border-b border-line pb-1.5">
          <div className="text-[0.55rem] font-medium uppercase tracking-wider">Category</div>
          <div className="h-1 w-8 bg-line" />
        </div>
        <div className="mt-2 flex items-center justify-between border border-accent bg-accent/15 px-2 py-1.5">
          <div className="text-[0.5rem] font-medium">Section takeover</div>
          <div className="text-[0.4rem] uppercase tracking-[0.16em] text-accent">Presented by your brand</div>
        </div>
        <div className="mt-2 grid flex-1 grid-cols-2 gap-2">
          <div className="border border-accent/60 bg-accent/10 p-1.5">
            <div className="h-12 border border-line bg-paper-deep" />
            <div className="mt-1 h-1.5 w-full bg-ink/70" />
            <div className="mt-1 h-1 w-2/3 bg-line" />
          </div>
          <div>
            <div className="h-12 border border-line bg-paper-deep" />
            <div className="mt-1 h-1 w-full bg-line" />
            <div className="mt-1 h-1 w-3/4 bg-line" />
            <div className="mt-1 h-1 w-1/2 bg-line" />
          </div>
        </div>
      </div>
    </BrowserFrame>
  );
}

function NewsletterMock() {
  return (
    <div className="flex h-full flex-col overflow-hidden border border-line bg-ink p-2.5 text-paper">
      <div className="flex items-center justify-between border-b border-paper/15 pb-1.5">
        <div className="text-[0.5rem] uppercase tracking-[0.18em] text-paper/60">Daily briefing</div>
        <div className="text-[0.45rem] text-paper/40">06:30</div>
      </div>
      <div className="mt-2 border border-accent bg-accent/20 px-2 py-2 text-center">
        <div className="text-[0.45rem] uppercase tracking-[0.18em] text-accent">Sponsored</div>
        <div className="mt-0.5 text-[0.55rem] font-medium">Your brand · top of inbox</div>
      </div>
      <div className="mt-2 space-y-1">
        <div className="h-1.5 w-4/5 bg-paper/70" />
        <div className="h-1 w-full bg-paper/25" />
        <div className="h-1 w-5/6 bg-paper/25" />
      </div>
      <div className="mt-2 h-1.5 w-2/3 bg-paper/70" />
      <div className="mt-1 h-1 w-full bg-paper/25" />
      <div className="mt-1 h-1 w-3/4 bg-paper/25" />
      <div className="mt-auto flex items-center justify-between border-t border-paper/15 pt-1.5">
        <div className="h-1 w-10 bg-paper/25" />
        <div className="h-1 w-6 bg-accent/60" />
      </div>
    </div>
  );
}

const placements = [
  {
    tag: "01 · First screen",
    title: "Homepage leaderboard",
    pitch: "The first commercial message on the page, before a single scroll. Built for launches and brand recall.",
    spec: "970×90 desktop · 320×100 mobile",
    rate: "CPM from $12 · $2,500/mo",
  },
  {
    tag: "02 · Peak attention",
    title: "In-article unit",
    pitch: "Mid-read is where attention is highest. The unit sits inside the story, clearly labeled, never disguised as editorial.",
    spec: "Native unit · every article",
    rate: "CPM from $9 · $1,800/mo",
  },
  {
    tag: "03 · Context",
    title: "Category takeover",
    pitch: "Own the section readers came for. One brand per category, with the section flag and top story carrying your name.",
    spec: "Section flag + first card",
    rate: "Custom · weekly or monthly",
  },
  {
    tag: "04 · Owned inbox",
    title: "Newsletter sponsorship",
    pitch: "No algorithm between you and the reader. A dedicated slot at the top of the daily briefing.",
    spec: "Top slot · daily send",
    rate: "CPM from $15 · $3,200/mo",
  },
];

export function PlacementMap({ domain }: PlacementMapProps) {
  return (
    <section className="mt-12">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-line pb-2">
        <h2 className="font-[family-name:var(--font-display)] text-3xl">Where your ad lands</h2>
        <span className="eyebrow text-muted">Placement map</span>
      </div>
      <p className="mt-3 text-sm text-muted leading-relaxed max-w-2xl">
        No footer dumps. Each position is chosen for attention and context, labeled as advertising,
        and measured. Pick one or combine them into a flight.
      </p>

      <div className="mt-6 grid gap-5 md:grid-cols-2">
        {placements.map((p, i) => (
          <article key={p.title} className="border border-line bg-paper p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="eyebrow text-accent">{p.tag}</div>
              <div className="text-[0.55rem] uppercase tracking-[0.14em] text-muted">{p.rate}</div>
            </div>
            <div className="mt-3 h-[210px]">
              {i === 0 ? (
                <HomepageMock domain={domain} />
              ) : i === 1 ? (
                <ArticleMock domain={domain} />
              ) : i === 2 ? (
                <CategoryMock domain={domain} />
              ) : (
                <NewsletterMock />
              )}
            </div>
            <h3 className="mt-3 font-[family-name:var(--font-display)] text-xl">{p.title}</h3>
            <p className="mt-1 text-sm text-muted leading-relaxed">{p.pitch}</p>
            <div className="mt-2 text-[0.6rem] uppercase tracking-[0.14em] text-muted">{p.spec}</div>
          </article>
        ))}
      </div>

      <div className="mt-5 grid gap-4 border border-line bg-paper-deep/30 p-4 sm:grid-cols-3">
        <div>
          <div className="eyebrow text-accent">Attention first</div>
          <p className="mt-1 text-xs text-muted leading-relaxed">
            Top and mid-page positions only. We do not sell slots readers have learned to ignore.
          </p>
        </div>
        <div>
          <div className="eyebrow text-accent">Context sells</div>
          <p className="mt-1 text-xs text-muted leading-relaxed">
            Category and article placements reach readers already inside the topic.
          </p>
        </div>
        <div>
          <div className="eyebrow text-accent">Clearly labeled</div>
          <p className="mt-1 text-xs text-muted leading-relaxed">
            Every paid unit says Advertisement or Sponsored. Trust is the inventory.
          </p>
        </div>
      </div>
    </section>
  );
}

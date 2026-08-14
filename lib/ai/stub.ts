import { BRIEFING_ATTRIBUTION_FOOTER } from "@/lib/ai/briefing-policy";
import { slugify } from "@/lib/utils";
import type { AIService, SocialPlatform } from "@/lib/ai/types";

const RISK_KEYWORDS = [
  { type: "advice", pattern: /\b(buy now|guaranteed return|can't lose|must invest|price target you should)\b/i },
  { type: "security", pattern: /\b(inside information|tip to buy|guaranteed yield|risk-free return)\b/i },
  { type: "valuation", pattern: /\b(will double|sure profit|cannot fail)\b/i },
];

function detectRisk(text: string) {
  const hits = RISK_KEYWORDS.filter((k) => k.pattern.test(text)).map((k) => k.type);
  const claimRisk =
    hits.length === 0 ? "NONE" : hits.includes("advice") || hits.includes("security")
      ? "CRITICAL"
      : hits.length > 1
        ? "HIGH"
        : "MEDIUM";
  return { hits, claimRisk };
}

function classifyFromText(title: string, description = "") {
  const text = `${title} ${description}`.toLowerCase();
  let categorySlug = "news";
  if (text.includes("property") || text.includes("real estate") || text.includes("housing") || text.includes("rent"))
    categorySlug = "property";
  else if (text.includes("nse") || text.includes("stock") || text.includes("share") || text.includes("equity"))
    categorySlug = "markets";
  else if (text.includes("invest") || text.includes("fund") || text.includes("private equity"))
    categorySlug = "investment";
  else if (text.includes("construction") || text.includes("developer") || text.includes("cement"))
    categorySlug = "construction";
  else if (text.includes("land") || text.includes("title deed") || text.includes("acre")) categorySlug = "land";
  else if (text.includes("policy") || text.includes("law") || text.includes("levy")) categorySlug = "policy";
  else if (text.includes("finance") || text.includes("bank") || text.includes("loan") || text.includes("mortgage"))
    categorySlug = "finance";
  else if (text.includes("economy") || text.includes("inflation") || text.includes("gdp")) categorySlug = "economy";
  else if (text.includes("business") || text.includes("market") || text.includes("trade")) categorySlug = "business";

  const { hits, claimRisk } = detectRisk(text);
  return {
    categorySlug,
    tags: Array.from(
      new Set(
        text
          .split(/[^a-z0-9]+/)
          .filter((w) => w.length > 4)
          .slice(0, 8),
      ),
    ),
    contentType: categorySlug === "markets" || categorySlug === "investment" ? "NEWS" : "NEWS",
    claimRisk,
    requiresHumanApproval: true,
    highRiskClaimTypes: hits,
  };
}

export class StubProvider implements AIService {
  async generateArticle(input: {
    headline: string;
    sourceSummary: string;
    sourceUrl: string;
    tone?: string;
  }) {
    const title = input.headline.replace(/\s+/g, " ").trim();
    const summary =
      input.sourceSummary?.replace(/\s+/g, " ").trim() ||
      "A developing story in property, investment, or business.";
    const subtitle = "Habari Mali briefing: what happened, why it matters, and what to watch next.";
    const host = (() => {
      try {
        return new URL(input.sourceUrl).hostname.replace(/^www\./, "");
      } catch {
        return "the original publisher";
      }
    })();

    // Fully rewritten framing — not a close paraphrase of any single outlet's lede.
    const body = `<p><strong>What happened.</strong> Early reporting from ${host} describes a development that Habari Mali is briefing for international and local readers: ${summary}</p>
<h2>Why it matters</h2>
<p>This sits at the intersection of property markets, investment, and business. Practical questions are who is affected, what decisions may follow, and how reliable the early reporting appears to be.</p>
<h2>Context</h2>
<p>Habari Mali produces an original briefing from publicly available headline and summary metadata. We do not scrape or republish the full copyrighted article. Under common-law fair dealing / fair use principles we use short factual reporting as the basis for a transformative summary, with clear attribution and a link to the primary publisher.</p>
<ul>
<li>Confirm whether the story rests on official statements, peer-reviewed evidence, or early claims.</li>
<li>Separate market commentary from personal advice — this briefing is news/education, not investment advice.</li>
<li>Watch for follow-up documents, regulator responses, or corrected figures.</li>
</ul>
<h2>What to watch next</h2>
<p>Look for clarifying statements from institutions named in the reporting, data releases, and whether independent experts corroborate or challenge the initial framing.</p>
${BRIEFING_ATTRIBUTION_FOOTER(host, input.sourceUrl)}`;

    return {
      title,
      subtitle,
      body,
      excerpt: summary.slice(0, 180),
    };
  }

  async summarizeArticle(text: string) {
    const clean = text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    return clean.slice(0, 280) + (clean.length > 280 ? "…" : "");
  }

  async classifyArticle(input: { title: string; description?: string }) {
    return classifyFromText(input.title, input.description);
  }

  async generateSEO(input: { title: string; body: string }) {
    const plain = input.body.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    return {
      seoTitle: input.title.slice(0, 60),
      seoDescription: plain.slice(0, 155),
      slug: slugify(input.title).slice(0, 80),
      socialCaption: `${input.title} — Habari Mali`,
    };
  }

  async generateSocialPost(input: {
    title: string;
    excerpt: string;
    url: string;
    platform: SocialPlatform;
  }) {
    switch (input.platform) {
      case "LINKEDIN":
        return `${input.title}\n\n${input.excerpt}\n\nRead on Habari Mali: ${input.url}\n\n#Property #Investment #Business`;
      case "X":
        return `${input.title.slice(0, 200)}\n${input.url}`;
      case "INSTAGRAM":
        return `${input.title}\n\n${input.excerpt}\n\nLink in bio · Habari Mali`;
      case "FACEBOOK":
        return `${input.title}\n\n${input.excerpt}\n\nFull story: ${input.url}`;
      case "WHATSAPP":
        return `Habari Mali: ${input.title}\n${input.url}`;
      case "TELEGRAM":
        return `<b>${input.title}</b>\n${input.excerpt}\n${input.url}`;
      default:
        return `${input.title} ${input.url}`;
    }
  }

  async detectDuplicate(input: {
    title: string;
    candidates: { id: string; title: string }[];
  }) {
    const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const target = normalize(input.title);
    let best: { id: string; score: number } | null = null;
    for (const c of input.candidates) {
      const cand = normalize(c.title);
      const a = new Set(target.split(" "));
      const b = new Set(cand.split(" "));
      const inter = [...a].filter((x) => b.has(x)).length;
      const score = inter / Math.max(a.size, b.size, 1);
      if (!best || score > best.score) best = { id: c.id, score };
    }
    const isDuplicate = !!best && best.score >= 0.72;
    return { isDuplicate, matchedId: isDuplicate ? best?.id : undefined, score: best?.score ?? 0 };
  }

  async factCheckClaims(text: string) {
    const sentences = text
      .replace(/<[^>]+>/g, " ")
      .split(/[.!?]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 40);
    const claims = sentences.slice(0, 6).map((s) => {
      const risky = /\b(cure|guaranteed|always|never|prove[sd]?|miracle)\b/i.test(s);
      return {
        text: s,
        needsVerification: risky,
        reason: risky ? "Absolute or guaranteed-return language requires sourcing" : "Routine claim",
      };
    });
    return {
      claims,
      overallStatus: claims.some((c) => c.needsVerification) ? "PENDING" : "VERIFIED",
    };
  }

  async generateNewsletter(input: {
    articles: { title: string; excerpt: string; url: string }[];
  }) {
    const items = input.articles
      .map((a) => `<li><a href="${a.url}"><strong>${a.title}</strong></a> — ${a.excerpt}</li>`)
      .join("");
    return {
      subject: `Habari Mali briefing: ${input.articles[0]?.title ?? "Today's market stories"}`,
      bodyHtml: `<h1>Habari Mali Digest</h1><ul>${items}</ul><p>This newsletter is informational and not investment advice.</p>`,
    };
  }

  async generateTags(input: { title: string; body: string }) {
    return classifyFromText(input.title, input.body).tags.slice(0, 6);
  }

  async generateRelatedContent(input: { title: string; categorySlug: string }) {
    return [`More in ${input.categorySlug}`, input.title];
  }

  async suggestOutline(topic: string) {
    return [
      `Context: why ${topic} matters now`,
      "What the evidence or reporting shows",
      "Stakeholder and policy angles",
      "Limitations and open questions",
      "What to watch next",
    ];
  }

  async generateFAQ(input: { title: string; body: string }) {
    return [
      {
        q: `What is this story about?`,
        a: await this.summarizeArticle(input.body || input.title),
      },
      {
        q: "Is this investment advice?",
        a: "No. Habari Mali publishes news and educational information, not personalized investment advice.",
      },
    ];
  }

  async generateSocialCampaign(input: {
    brief: string;
    linkUrl?: string;
    platforms?: SocialPlatform[];
  }) {
    const platforms = input.platforms || [
      "LINKEDIN",
      "FACEBOOK",
      "INSTAGRAM",
      "X",
      "WHATSAPP",
      "TELEGRAM",
    ];
    const title = input.brief.split(/[.!\n]/)[0]?.trim().slice(0, 90) || "Habari Mali update";
    const excerpt = input.brief.slice(0, 220);
    const url = input.linkUrl || "https://habarimali.news";
    const variants: { platform: SocialPlatform; content: string }[] = [];
    for (const platform of platforms) {
      variants.push({
        platform,
        content: await this.generateSocialPost({ title, excerpt, url, platform }),
      });
    }
    return {
      title,
      imagePrompt: `Editorial property and business photography, clean and trustworthy, related to: ${title}. No text overlay, no logos, photorealistic.`,
      variants,
    };
  }

  async generateFictionEpisode(input: {
    brief: string;
    seriesTitle?: string;
    episodeNumber?: number;
    totalHint?: number;
    previousCliffhanger?: string;
    tone?: string;
  }) {
    const series = input.seriesTitle || "Night Shift: Untitled";
    const ep = input.episodeNumber || 1;
    const seed = input.brief.slice(0, 80) || "a missing sample";
    return {
      headline: `They Hid the Truth About ${seed.replace(/\.$/, "")} — Until 2:11 a.m.`,
      dek: `Ep ${ep}${input.totalHint ? `/${input.totalHint}` : ""} · A cold open you can’t unread.`,
      cliffhanger: input.previousCliffhanger
        ? `The last thread snaps: ${input.previousCliffhanger.slice(0, 120)}`
        : "Someone is already waiting in the stairwell — and they know her name.",
      bodyParagraphs: [
        `The corridor lights flickered once — the hour ${series} readers dread. She told herself it was the generator. She told herself a lot of things.`,
        `Brief from the newsroom: ${input.brief}`,
        `This is fiction. Invented characters, invented stakes — built to keep you swiping to the next episode, never to diagnose or treat anyone.`,
        `A note appeared where it shouldn’t. Three words. A time. A name she wasn’t ready to say out loud.`,
        `She chose the wrong door on purpose. That’s how stories — and dopamine — work.`,
      ],
      imagePrompt: `Cinematic Nairobi skyline at dusk, glass towers and construction cranes, moody teal and amber light, shallow depth of field, photorealistic, no text, no logos. Tone: ${input.tone || "tense, addictive thriller"}`,
      seriesTitleSuggestion: series,
      tags: ["fiction", "thriller", "binge", "series"],
    };
  }
}

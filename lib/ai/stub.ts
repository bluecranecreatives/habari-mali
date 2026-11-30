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
    const host = (() => {
      try {
        return new URL(input.sourceUrl).hostname.replace(/^www\./, "");
      } catch {
        return "the original publisher";
      }
    })();
    const clean = (input.sourceSummary || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const sentences = clean
      .split(/(?<=[.!?])\s+(?=[A-Z0-9"'(])/)
      .map((s) => s.trim())
      .filter(
        (s) =>
          s.length >= 45 &&
          !/^(sign up|subscribe|read more|follow us|advertisement|share this|copyright)/i.test(s),
      );
    const kept: string[] = [];
    let budget = 2600;
    for (const s of sentences) {
      if (kept.length >= 24 || budget <= 0) break;
      kept.push(s);
      budget -= s.length;
    }
    const lead =
      kept[0] || "Details are still emerging in this developing story; this page updates as reporting firms up.";
    const rest = kept.slice(1);
    const third = Math.ceil(rest.length / 3);
    const paras: string[] = [`<p>${lead}</p>`];
    if (rest.length) paras.push(`<p>${rest.slice(0, third).join(" ")}</p>`);
    if (rest.length > third) paras.push(`<p>${rest.slice(third, third * 2).join(" ")}</p>`);
    if (rest.length > third * 2) paras.push(`<p>${rest.slice(third * 2).join(" ")}</p>`);
    const body = `${paras.join("\n")}\n${BRIEFING_ATTRIBUTION_FOOTER(host, input.sourceUrl)}`;
    return {
      title,
      subtitle: lead.slice(0, 160),
      body,
      excerpt: lead.slice(0, 200),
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
      subject: `Habari Mali: ${input.articles[0]?.title ?? "Today's market stories"}`,
      bodyHtml: `<h1>Habari Mali Digest</h1><ul>${items}</ul>`,
    };
  }

  async generateTags(input: { title: string; body: string }) {
    return classifyFromText(input.title, input.body).tags.slice(0, 6);
  }

  async generateRelatedContent(input: { title: string; categorySlug: string }) {
    return [`More in ${input.categorySlug}`, input.title];
  }

  async suggestOutline(topic: string) {
    void topic;
    return ["Lede", "Facts", "Reaction", "What comes next"];
  }

  async generateFAQ(input: { title: string; body: string }) {
    return [
      {
        q: "What is this story about?",
        a: await this.summarizeArticle(input.body || input.title),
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
    const series = input.seriesTitle || "The Westlands Envelope";
    const ep = input.episodeNumber || 1;
    const seed = input.brief.replace(/\s+/g, " ").trim().slice(0, 90) || "a title deed that should not exist";
    return {
      headline: ep === 1 ? "The envelope was already on her desk" : `Episode ${ep}: they asked her to sign before lunch`,
      dek: `She still had ${seed.replace(/\.$/, "")} on her mind when the WhatsApp ticks stayed grey.`,
      cliffhanger: input.previousCliffhanger
        ? `The same number called again. This time nobody spoke.`
        : "Her phone lit up: ‘Don’t take Waiyaki. Use the back road.’",
      bodyParagraphs: [
        `Joyce left the registry at 4:40 because the photocopier jammed and she refused to stay and fight it. The envelope was under her keyboard. No stamp. Her name in ballpoint that pressed through the paper.`,
        `Inside: a copy of a title. Kilimani. A plot number she had filed that morning for a different file. She checked the stack. The original was gone.`,
        `Outside, matatus argued with the rain. She stood under the overhang and called her brother. He said, “If it’s a copy, it’s already late.”`,
        `The brief she had been given was simple: ${input.brief}`,
        `At the stage, a man in a navy sweater was reading the same plot number off a crumpled printout. He looked up, then didn’t.`,
        `Joyce took the service stairs because the lift still smelled of yesterday’s milk. On the landing, someone had written a time on the wall in pencil: 5:15. It was 5:12.`,
      ],
      imagePrompt: `Nairobi office block at dusk, wet pavement, fluorescent windows, documentary photograph, no text, no logos. Series: ${series}`,
      seriesTitleSuggestion: series,
      tags: ["fiction", "nairobi", "property", "land"],
    };
  }
}

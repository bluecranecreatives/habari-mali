import { slugify } from "@/lib/utils";
import type { AIService, SocialPlatform } from "@/lib/ai/types";

const RISK_KEYWORDS = [
  { type: "medication", pattern: /\b(dose|dosage|mg\b|prescription drug|take this pill)\b/i },
  { type: "treatment", pattern: /\b(cure|treat with|therapy protocol|you should take)\b/i },
  { type: "diagnosis", pattern: /\b(you have|diagnos(?:e|is)|self-check for)\b/i },
  { type: "emergency", pattern: /\b(call emergency|life-threatening|seek ER|overdose)\b/i },
];

function detectRisk(text: string) {
  const hits = RISK_KEYWORDS.filter((k) => k.pattern.test(text)).map((k) => k.type);
  const claimRisk =
    hits.length === 0 ? "NONE" : hits.includes("emergency") || hits.includes("medication")
      ? "CRITICAL"
      : hits.length > 1
        ? "HIGH"
        : "MEDIUM";
  return { hits, claimRisk };
}

function classifyFromText(title: string, description = "") {
  const text = `${title} ${description}`.toLowerCase();
  let categorySlug = "news";
  if (text.includes("ai") || text.includes("artificial intelligence")) categorySlug = "ai-healthcare";
  else if (text.includes("pharma") || text.includes("drug")) categorySlug = "pharmaceuticals";
  else if (text.includes("hospital")) categorySlug = "hospitals-systems";
  else if (text.includes("research") || text.includes("trial") || text.includes("study"))
    categorySlug = "medical-research";
  else if (text.includes("policy") || text.includes("law")) categorySlug = "policy";
  else if (text.includes("nutrition") || text.includes("diet")) categorySlug = "nutrition";
  else if (text.includes("wellness") || text.includes("mental")) categorySlug = "wellness";
  else if (text.includes("business") || text.includes("market")) categorySlug = "business";
  else if (text.includes("health")) categorySlug = "healthcare";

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
    contentType: categorySlug === "medical-research" ? "RESEARCH" : "NEWS",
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
      "A developing story in healthcare and related policy.";
    const subtitle = "MedInsight briefing: what happened, why it matters, and what to watch next.";
    const host = (() => {
      try {
        return new URL(input.sourceUrl).hostname.replace(/^www\./, "");
      } catch {
        return "the original publisher";
      }
    })();

    const body = `<p><strong>What happened.</strong> ${summary}</p>
<h2>Why it matters</h2>
<p>This development sits at the intersection of healthcare delivery, policy, and public understanding. For international readers, the practical questions are who is affected, what decisions may follow, and how reliable the early reporting is.</p>
<h2>Context</h2>
<p>MedInsight is summarizing publicly available reporting from ${host}. We do not republish the full copyrighted article. Instead we provide an original briefing so you can understand the stakes quickly, then continue with primary reporting if you need the complete account.</p>
<ul>
<li>Confirm whether the story is based on official statements, peer-reviewed evidence, or early claims.</li>
<li>Separate policy or business implications from clinical advice — this briefing is news/education, not medical advice.</li>
<li>Watch for follow-up documents, regulator responses, or corrected figures.</li>
</ul>
<h2>What to watch next</h2>
<p>Look for clarifying statements from institutions named in the reporting, data releases, and whether independent experts corroborate or challenge the initial framing.</p>
<p class="mi-source-cta"><a href="${input.sourceUrl}" rel="noopener noreferrer">Read the full original story on ${host}</a> — then return here for related MedInsight analysis and explainers.</p>
<p><em>This MedInsight briefing is original editorial synthesis with attribution. It is not a copy of the source article and is not medical advice.</em></p>`;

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
      socialCaption: `${input.title} — MedInsight`,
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
        return `${input.title}\n\n${input.excerpt}\n\nRead on MedInsight: ${input.url}\n\n#Healthcare #PublicHealth`;
      case "X":
        return `${input.title.slice(0, 200)}\n${input.url}`;
      case "INSTAGRAM":
        return `${input.title}\n\n${input.excerpt}\n\nLink in bio · MedInsight`;
      case "FACEBOOK":
        return `${input.title}\n\n${input.excerpt}\n\nFull story: ${input.url}`;
      case "WHATSAPP":
        return `MedInsight: ${input.title}\n${input.url}`;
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
        reason: risky ? "Absolute or medical-outcome language requires sourcing" : "Routine claim",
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
      subject: `MedInsight briefing: ${input.articles[0]?.title ?? "Today's healthcare stories"}`,
      bodyHtml: `<h1>MedInsight Digest</h1><ul>${items}</ul><p>This newsletter is informational and not medical advice.</p>`,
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
        q: "Is this medical advice?",
        a: "No. MedInsight publishes news and educational information, not personalized medical advice.",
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
    const title = input.brief.split(/[.!\n]/)[0]?.trim().slice(0, 90) || "MedInsight update";
    const excerpt = input.brief.slice(0, 220);
    const url = input.linkUrl || "https://medinsight.news";
    const variants: { platform: SocialPlatform; content: string }[] = [];
    for (const platform of platforms) {
      variants.push({
        platform,
        content: await this.generateSocialPost({ title, excerpt, url, platform }),
      });
    }
    return {
      title,
      imagePrompt: `Editorial healthcare photography, clean and trustworthy, related to: ${title}. No text overlay, no logos, photorealistic.`,
      variants,
    };
  }
}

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
    const subtitle = `Briefing based on publicly reported developments. Original source: ${input.sourceUrl}`;
    const body = `<p>${input.sourceSummary || "A developing story in healthcare and related policy."}</p>
<p>This MedInsight briefing summarizes publicly available reporting. It is not medical advice and does not reproduce full copyrighted articles.</p>
<p>Readers should consult primary sources and qualified professionals for clinical decisions.</p>
<p><a href="${input.sourceUrl}" rel="noopener noreferrer">Read the original source</a></p>`;
    return {
      title,
      subtitle,
      body,
      excerpt: subtitle.slice(0, 180),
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
}

import type { AIService, SocialPlatform } from "@/lib/ai/types";
import { BRIEFING_SYSTEM_PROMPT } from "@/lib/ai/briefing-policy";
import { fictionSystemPrompt } from "@/lib/ai/fiction-guidelines";
import { StubProvider } from "@/lib/ai/stub";
import { pickHook } from "@/lib/editorial/hooks";

type ChatFn = (system: string, user: string) => Promise<string | null>;

async function fictionViaChat(
  chat: ChatFn,
  stub: StubProvider,
  input: Parameters<AIService["generateFictionEpisode"]>[0],
) {
  const content = await chat(
    fictionSystemPrompt(input.tone ? `Tone: ${input.tone}` : undefined),
    JSON.stringify({
      brief: input.brief,
      seriesTitle: input.seriesTitle || null,
      episodeNumber: input.episodeNumber || null,
      totalHint: input.totalHint || null,
      previousCliffhanger: input.previousCliffhanger || null,
    }),
  );
  if (!content) return stub.generateFictionEpisode(input);
  try {
    const parsed = JSON.parse(content.replace(/```json|```/g, "").trim()) as {
      headline?: string;
      dek?: string;
      cliffhanger?: string;
      bodyParagraphs?: string[];
      imagePrompt?: string;
      seriesTitleSuggestion?: string;
      tags?: string[];
    };
    const paragraphs = Array.isArray(parsed.bodyParagraphs)
      ? parsed.bodyParagraphs.map(String).filter(Boolean)
      : [];
    if (!parsed.headline || paragraphs.length < 2) {
      return stub.generateFictionEpisode(input);
    }
    return {
      headline: String(parsed.headline),
      dek: String(parsed.dek || "").slice(0, 220),
      cliffhanger: String(parsed.cliffhanger || "The next door is already unlocked."),
      bodyParagraphs: paragraphs.slice(0, 10),
      imagePrompt:
        String(parsed.imagePrompt || "").trim() ||
        `Cinematic moody scene for: ${parsed.headline}. Photorealistic, no text, no logos.`,
      seriesTitleSuggestion: String(
        parsed.seriesTitleSuggestion || input.seriesTitle || "Habari Mali Fiction",
      ),
      tags: Array.isArray(parsed.tags) ? parsed.tags.map(String).slice(0, 8) : ["fiction"],
    };
  } catch {
    return stub.generateFictionEpisode(input);
  }
}

async function articleViaChat(
  chat: ChatFn,
  stub: StubProvider,
  input: {
    headline: string;
    sourceSummary: string;
    sourceUrl: string;
    tone?: string;
  },
) {
  const hook = pickHook(input.headline);
  const content = await chat(
    `${BRIEFING_SYSTEM_PROMPT}\nTone override: ${input.tone || "precise, international, non-sensational"}.\nOpening hook: ${hook.name} — ${hook.article}`,
    JSON.stringify({
      headline: input.headline,
      sourceSummary: input.sourceSummary,
      sourceUrl: input.sourceUrl,
      hook,
      rules:
        "Write a clean news brief in a natural human voice. Vary sentence rhythm; avoid stock transitions and AI phrasing. Name the outlet once, in the first paragraph, then refer to people, companies and institutions by name — no source-name repetition. One quiet source link at the end. No legal essays. No advice disclaimers.",
    }),
  );
  if (!content) return stub.generateArticle(input);
  try {
    const parsed = JSON.parse(content.replace(/```json|```/g, "").trim());
    return {
      title: parsed.title ?? input.headline,
      subtitle: parsed.subtitle ?? "",
      body: parsed.body ?? `<p>${input.sourceSummary}</p>`,
      excerpt: parsed.excerpt ?? input.sourceSummary.slice(0, 180),
    };
  } catch {
    return stub.generateArticle(input);
  }
}

async function newsletterViaChat(
  chat: ChatFn,
  stub: StubProvider,
  input: Parameters<AIService["generateNewsletter"]>[0],
) {
  const content = await chat(
    `Write a Habari Mali property, investment, and business newsletter. Return JSON only: { "subject": string, "bodyHtml": string }.
Include a short intro and a bullet list of stories with links. Do not add an investment-advice disclaimer.`,
    JSON.stringify(input),
  );
  if (!content) return stub.generateNewsletter(input);
  try {
    const parsed = JSON.parse(content.replace(/```json|```/g, "").trim());
    if (!parsed.subject || !parsed.bodyHtml) return stub.generateNewsletter(input);
    return {
      subject: String(parsed.subject),
      bodyHtml: String(parsed.bodyHtml),
    };
  } catch {
    return stub.generateNewsletter(input);
  }
}

async function campaignViaChat(chat: ChatFn, stub: StubProvider, input: {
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
  const hook = pickHook(input.brief);
  const content = await chat(
    `You are Habari Mali's social editor. Create ORIGINAL platform-adapted posts from an editor brief.
Never give investment advice. Never invent statistics. Tone: precise, calm, international.
Return JSON only: { "title": string, "imagePrompt": string, "variants": [ { "platform": string, "content": string } ] }
Platforms required: ${platforms.join(", ")}.
Rules:
- Open every variant with a ${hook.name} hook: ${hook.social}
- X: max ~260 chars including URL; one idea, one stat
- THREADS: conversational, 2-4 short lines, no hashtag wall
- INSTAGRAM: first line under 125 chars, then 3-5 short lines; max 3 hashtags
- LINKEDIN: one original observation, 2 short paragraphs, no "I'm excited to share"
- FACEBOOK: conversational + link, end with a question
- TIKTOK/YOUTUBE SHORTS: 6-10 word on-screen line + short caption
- WHATSAPP/TELEGRAM: 1-2 sentences + link
- Voice: natural, specific, no AI phrasing, no source-name spam; attribute at most once, quietly.
Include linkUrl when provided.`,
    JSON.stringify({ brief: input.brief, linkUrl: input.linkUrl || null, platforms }),
  );
  if (!content) return stub.generateSocialCampaign(input);
  try {
    const parsed = JSON.parse(content.replace(/```json|```/g, "").trim()) as {
      title?: string;
      imagePrompt?: string;
      variants?: { platform: string; content: string }[];
    };
    const byPlatform = new Map(
      (parsed.variants || []).map((v) => [v.platform.toUpperCase(), v.content]),
    );
    const variants = platforms.map((platform) => ({
      platform,
      content:
        byPlatform.get(platform) ||
        `${parsed.title || input.brief.slice(0, 80)}\n${input.linkUrl || ""}`.trim(),
    }));
    return {
      title: parsed.title || input.brief.slice(0, 80),
      imagePrompt:
        parsed.imagePrompt ||
        `Editorial property and business photo for: ${parsed.title || input.brief.slice(0, 60)}`,
      variants,
    };
  } catch {
    return stub.generateSocialCampaign(input);
  }
}

export class OpenAIProvider implements AIService {
  private stub = new StubProvider();

  constructor(
    private apiKey: string,
    private model: string,
  ) {}

  private async chat(system: string, user: string): Promise<string | null> {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: this.model,
          temperature: 0.4,
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
        }),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      return data.choices?.[0]?.message?.content ?? null;
    } catch {
      return null;
    }
  }

  async generateArticle(input: {
    headline: string;
    sourceSummary: string;
    sourceUrl: string;
    tone?: string;
  }) {
    return articleViaChat((s, u) => this.chat(s, u), this.stub, input);
  }

  summarizeArticle = (text: string) => this.stub.summarizeArticle(text);
  classifyArticle = (input: { title: string; description?: string }) =>
    this.stub.classifyArticle(input);
  generateSEO = (input: { title: string; body: string }) => this.stub.generateSEO(input);

  async generateSocialPost(input: Parameters<AIService["generateSocialPost"]>[0]) {
    const limits: Record<string, string> = {
      X: "Max ~260 chars including URL. Punchy, no hashtag spam.",
      LINKEDIN: "Professional markets tone, 2 short paragraphs + URL + 2-3 hashtags.",
      FACEBOOK: "Conversational, clear CTA to read on Habari Mali.",
      INSTAGRAM: "Caption-first, no raw URL required (link in bio). Use line breaks.",
      WHATSAPP: "Very short share message with URL.",
      TELEGRAM: "Can use simple HTML <b>title</b>; include URL.",
    };
    const content = await this.chat(
      `You write Habari Mali social copy for property, investment, and business news. Never give investment advice. Never invent facts.
Return ONLY the post text (no JSON, no quotes). Platform rules: ${limits[input.platform] || "Keep concise."}
Disclose nothing about being AI. Brand: Habari Mali.`,
      JSON.stringify(input),
    );
    if (!content) return this.stub.generateSocialPost(input);
    return content.trim().replace(/^["']|["']$/g, "");
  }

  detectDuplicate = (input: Parameters<AIService["detectDuplicate"]>[0]) =>
    this.stub.detectDuplicate(input);
  factCheckClaims = (text: string) => this.stub.factCheckClaims(text);
  generateNewsletter = (input: Parameters<AIService["generateNewsletter"]>[0]) =>
    newsletterViaChat((s, u) => this.chat(s, u), this.stub, input);
  generateTags = (input: { title: string; body: string }) => this.stub.generateTags(input);
  generateRelatedContent = (input: { title: string; categorySlug: string }) =>
    this.stub.generateRelatedContent(input);
  suggestOutline = (topic: string) => this.stub.suggestOutline(topic);
  generateFAQ = (input: { title: string; body: string }) => this.stub.generateFAQ(input);
  generateSocialCampaign = (input: Parameters<AIService["generateSocialCampaign"]>[0]) =>
    campaignViaChat((s, u) => this.chat(s, u), this.stub, input);
  generateFictionEpisode = (input: Parameters<AIService["generateFictionEpisode"]>[0]) =>
    fictionViaChat((s, u) => this.chat(s, u), this.stub, input);
}

export class AnthropicProvider implements AIService {
  private stub = new StubProvider();

  constructor(
    private apiKey: string,
    private model: string,
  ) {}

  private async chat(system: string, user: string): Promise<string | null> {
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "x-api-key": this.apiKey,
          "anthropic-version": "2023-06-01",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: this.model,
          max_tokens: 4096,
          system,
          messages: [{ role: "user", content: user }],
        }),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        content?: { type: string; text?: string }[];
      };
      return data.content?.find((c) => c.type === "text")?.text ?? null;
    } catch {
      return null;
    }
  }

  generateArticle = (input: Parameters<AIService["generateArticle"]>[0]) =>
    articleViaChat((s, u) => this.chat(s, u), this.stub, input);
  summarizeArticle = (text: string) => this.stub.summarizeArticle(text);
  classifyArticle = (input: { title: string; description?: string }) =>
    this.stub.classifyArticle(input);
  generateSEO = (input: { title: string; body: string }) => this.stub.generateSEO(input);
  async generateSocialPost(input: Parameters<AIService["generateSocialPost"]>[0]) {
    const content = await this.chat(
      "Write Habari Mali social copy only. No investment advice. Return post text only.",
      JSON.stringify(input),
    );
    return content?.trim() || this.stub.generateSocialPost(input);
  }
  detectDuplicate = (input: Parameters<AIService["detectDuplicate"]>[0]) =>
    this.stub.detectDuplicate(input);
  factCheckClaims = (text: string) => this.stub.factCheckClaims(text);
  generateNewsletter = (input: Parameters<AIService["generateNewsletter"]>[0]) =>
    newsletterViaChat((s, u) => this.chat(s, u), this.stub, input);
  generateTags = (input: { title: string; body: string }) => this.stub.generateTags(input);
  generateRelatedContent = (input: { title: string; categorySlug: string }) =>
    this.stub.generateRelatedContent(input);
  suggestOutline = (topic: string) => this.stub.suggestOutline(topic);
  generateFAQ = (input: { title: string; body: string }) => this.stub.generateFAQ(input);
  generateSocialCampaign = (input: Parameters<AIService["generateSocialCampaign"]>[0]) =>
    campaignViaChat((s, u) => this.chat(s, u), this.stub, input);
  generateFictionEpisode = (input: Parameters<AIService["generateFictionEpisode"]>[0]) =>
    fictionViaChat((s, u) => this.chat(s, u), this.stub, input);
}

export class GeminiProvider implements AIService {
  private stub = new StubProvider();

  constructor(
    private apiKey: string,
    private model: string,
  ) {}

  private async chat(system: string, user: string): Promise<string | null> {
    try {
      const model = this.model || "gemini-1.5-flash";
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${this.apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `${system}\n\n${user}` }] }],
          }),
        },
      );
      if (!res.ok) return null;
      const data = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      return data.candidates?.[0]?.content?.parts?.[0]?.text ?? null;
    } catch {
      return null;
    }
  }

  generateArticle = (input: Parameters<AIService["generateArticle"]>[0]) =>
    articleViaChat((s, u) => this.chat(s, u), this.stub, input);
  summarizeArticle = (text: string) => this.stub.summarizeArticle(text);
  classifyArticle = (input: { title: string; description?: string }) =>
    this.stub.classifyArticle(input);
  generateSEO = (input: { title: string; body: string }) => this.stub.generateSEO(input);
  async generateSocialPost(input: Parameters<AIService["generateSocialPost"]>[0]) {
    const content = await this.chat(
      "Write Habari Mali social copy only. No investment advice. Return post text only.",
      JSON.stringify(input),
    );
    return content?.trim() || this.stub.generateSocialPost(input);
  }
  detectDuplicate = (input: Parameters<AIService["detectDuplicate"]>[0]) =>
    this.stub.detectDuplicate(input);
  factCheckClaims = (text: string) => this.stub.factCheckClaims(text);
  generateNewsletter = (input: Parameters<AIService["generateNewsletter"]>[0]) =>
    newsletterViaChat((s, u) => this.chat(s, u), this.stub, input);
  generateTags = (input: { title: string; body: string }) => this.stub.generateTags(input);
  generateRelatedContent = (input: { title: string; categorySlug: string }) =>
    this.stub.generateRelatedContent(input);
  suggestOutline = (topic: string) => this.stub.suggestOutline(topic);
  generateFAQ = (input: { title: string; body: string }) => this.stub.generateFAQ(input);
  generateSocialCampaign = (input: Parameters<AIService["generateSocialCampaign"]>[0]) =>
    campaignViaChat((s, u) => this.chat(s, u), this.stub, input);
  generateFictionEpisode = (input: Parameters<AIService["generateFictionEpisode"]>[0]) =>
    fictionViaChat((s, u) => this.chat(s, u), this.stub, input);
}

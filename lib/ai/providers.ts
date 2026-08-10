import type { AIService, SocialPlatform } from "@/lib/ai/types";
import { StubProvider } from "@/lib/ai/stub";

type ChatFn = (system: string, user: string) => Promise<string | null>;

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
  const content = await chat(
    `You are a MedInsight healthcare newsroom assistant. Write an ORIGINAL briefing (never copy full source text).
Return JSON only: title, subtitle, body (HTML), excerpt.
Body MUST include:
- Opening "What happened" paragraph
- <h2>Why it matters</h2>
- <h2>Context</h2>
- <h2>What to watch next</h2>
- A clear CTA link to the sourceUrl with rel noopener
- Disclaimer that this is not medical advice and not a full republication
Tone: ${input.tone || "precise, international, non-sensational"}. Keep useful and specific, ~350-500 words.`,
    JSON.stringify(input),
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
    `Write a MedInsight healthcare newsletter. Return JSON only: { "subject": string, "bodyHtml": string }.
Include a short intro, a bullet list of stories with links, and a disclaimer that this is not medical advice.`,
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
  const content = await chat(
    `You are MedInsight's social editor. Create ORIGINAL platform-adapted posts from an editor brief.
Never give medical advice. Never invent statistics. Healthcare tone: precise, calm, international.
Return JSON only: { "title": string, "imagePrompt": string, "variants": [ { "platform": string, "content": string } ] }
Platforms required: ${platforms.join(", ")}.
Rules:
- X: max ~260 chars including URL
- INSTAGRAM: caption with line breaks; no mandatory URL
- LINKEDIN: professional, 2 short paragraphs + hashtags
- FACEBOOK: conversational + link
- WHATSAPP/TELEGRAM: short share text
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
        `Editorial healthcare photo for: ${parsed.title || input.brief.slice(0, 60)}`,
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
      LINKEDIN: "Professional healthcare tone, 2 short paragraphs + URL + 2-3 hashtags.",
      FACEBOOK: "Conversational, clear CTA to read on MedInsight.",
      INSTAGRAM: "Caption-first, no raw URL required (link in bio). Use line breaks.",
      WHATSAPP: "Very short share message with URL.",
      TELEGRAM: "Can use simple HTML <b>title</b>; include URL.",
    };
    const content = await this.chat(
      `You write MedInsight social copy for healthcare news. Never give medical advice. Never invent facts.
Return ONLY the post text (no JSON, no quotes). Platform rules: ${limits[input.platform] || "Keep concise."}
Disclose nothing about being AI. Brand: MedInsight.`,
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
          max_tokens: 2048,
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
      "Write MedInsight social copy only. No medical advice. Return post text only.",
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
      "Write MedInsight social copy only. No medical advice. Return post text only.",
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
}

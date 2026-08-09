import type { AIService } from "@/lib/ai/types";
import { StubProvider } from "@/lib/ai/stub";

class OpenAIProvider implements AIService {
  private stub = new StubProvider();
  private apiKey: string;
  private model: string;

  constructor(apiKey: string, model: string) {
    this.apiKey = apiKey;
    this.model = model;
  }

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
    const content = await this.chat(
      "You are a healthcare newsroom assistant. Write an ORIGINAL brief (not a copy). No medical advice. Cite the source URL. Return JSON: title, subtitle, body (HTML paragraphs), excerpt.",
      JSON.stringify(input),
    );
    if (!content) return this.stub.generateArticle(input);
    try {
      const parsed = JSON.parse(content.replace(/```json|```/g, "").trim());
      return {
        title: parsed.title ?? input.headline,
        subtitle: parsed.subtitle ?? "",
        body: parsed.body ?? `<p>${input.sourceSummary}</p>`,
        excerpt: parsed.excerpt ?? input.sourceSummary.slice(0, 180),
      };
    } catch {
      return this.stub.generateArticle(input);
    }
  }

  summarizeArticle = (text: string) => this.stub.summarizeArticle(text);
  classifyArticle = (input: { title: string; description?: string }) =>
    this.stub.classifyArticle(input);
  generateSEO = (input: { title: string; body: string }) => this.stub.generateSEO(input);
  generateSocialPost = (
    input: Parameters<AIService["generateSocialPost"]>[0],
  ) => this.stub.generateSocialPost(input);
  detectDuplicate = (input: Parameters<AIService["detectDuplicate"]>[0]) =>
    this.stub.detectDuplicate(input);
  factCheckClaims = (text: string) => this.stub.factCheckClaims(text);
  generateNewsletter = (input: Parameters<AIService["generateNewsletter"]>[0]) =>
    this.stub.generateNewsletter(input);
  generateTags = (input: { title: string; body: string }) => this.stub.generateTags(input);
  generateRelatedContent = (input: { title: string; categorySlug: string }) =>
    this.stub.generateRelatedContent(input);
  suggestOutline = (topic: string) => this.stub.suggestOutline(topic);
  generateFAQ = (input: { title: string; body: string }) => this.stub.generateFAQ(input);
}

export function getAIService(): AIService {
  const provider = (process.env.AI_PROVIDER || "stub").toLowerCase();
  const key = process.env.OPENAI_API_KEY;
  if (provider === "openai" && key) {
    return new OpenAIProvider(key, process.env.AI_MODEL || "gpt-4o-mini");
  }
  return new StubProvider();
}

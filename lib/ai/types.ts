export type ClassifyResult = {
  categorySlug: string;
  tags: string[];
  contentType: string;
  claimRisk: string;
  requiresHumanApproval: boolean;
  highRiskClaimTypes: string[];
};

export type SEOResult = {
  seoTitle: string;
  seoDescription: string;
  slug: string;
  socialCaption: string;
};

export type FactCheckResult = {
  claims: { text: string; needsVerification: boolean; reason: string }[];
  overallStatus: string;
};

export type SocialPlatform =
  | "LINKEDIN"
  | "FACEBOOK"
  | "INSTAGRAM"
  | "X"
  | "WHATSAPP"
  | "TELEGRAM";

export interface AIService {
  generateArticle(input: {
    headline: string;
    sourceSummary: string;
    sourceUrl: string;
    tone?: string;
  }): Promise<{ title: string; subtitle: string; body: string; excerpt: string }>;
  summarizeArticle(text: string): Promise<string>;
  classifyArticle(input: {
    title: string;
    description?: string;
  }): Promise<ClassifyResult>;
  generateSEO(input: {
    title: string;
    body: string;
  }): Promise<SEOResult>;
  generateSocialPost(input: {
    title: string;
    excerpt: string;
    url: string;
    platform: SocialPlatform;
  }): Promise<string>;
  detectDuplicate(input: {
    title: string;
    candidates: { id: string; title: string }[];
  }): Promise<{ isDuplicate: boolean; matchedId?: string; score: number }>;
  factCheckClaims(text: string): Promise<FactCheckResult>;
  generateNewsletter(input: {
    articles: { title: string; excerpt: string; url: string }[];
  }): Promise<{ subject: string; bodyHtml: string }>;
  generateTags(input: { title: string; body: string }): Promise<string[]>;
  generateRelatedContent(input: {
    title: string;
    categorySlug: string;
  }): Promise<string[]>;
  suggestOutline(topic: string): Promise<string[]>;
  generateFAQ(input: { title: string; body: string }): Promise<{ q: string; a: string }[]>;
  generateSocialCampaign(input: {
    brief: string;
    linkUrl?: string;
    platforms?: SocialPlatform[];
  }): Promise<{
    title: string;
    imagePrompt: string;
    variants: { platform: SocialPlatform; content: string }[];
  }>;
  generateFictionEpisode(input: {
    brief: string;
    seriesTitle?: string;
    episodeNumber?: number;
    totalHint?: number;
    previousCliffhanger?: string;
    tone?: string;
  }): Promise<{
    headline: string;
    dek: string;
    cliffhanger: string;
    bodyParagraphs: string[];
    imagePrompt: string;
    seriesTitleSuggestion: string;
    tags: string[];
  }>;
}

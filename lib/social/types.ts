export type SocialPlatformId =
  | "LINKEDIN"
  | "FACEBOOK"
  | "INSTAGRAM"
  | "X"
  | "WHATSAPP"
  | "TELEGRAM";

export type SocialPublishInput = {
  platform: string;
  content: string;
  url?: string | null;
  mediaUrl?: string | null;
  scheduledAt?: Date | null;
};

export type SocialPublishResult = {
  ok: boolean;
  externalId?: string;
  error?: string;
  /** True when post was only recorded locally (no live network send). */
  localOnly?: boolean;
};

export interface SocialConnector {
  readonly name: string;
  readonly configured: boolean;
  supports(platform: string): boolean;
  publish(input: SocialPublishInput): Promise<SocialPublishResult>;
}

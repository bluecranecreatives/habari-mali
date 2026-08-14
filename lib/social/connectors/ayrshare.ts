import type { SocialConnector, SocialPublishInput, SocialPublishResult } from "@/lib/social/types";

/** Habari Mali platform → Ayrshare platform slug */
const AYRSHARE_PLATFORMS: Record<string, string> = {
  X: "twitter",
  LINKEDIN: "linkedin",
  FACEBOOK: "facebook",
  INSTAGRAM: "instagram",
  TELEGRAM: "telegram",
  // WhatsApp is not on Ayrshare /post platforms list — handled as unsupported
};

export class AyrshareConnector implements SocialConnector {
  readonly name = "ayrshare";
  readonly configured: boolean;

  constructor(
    private apiKey: string,
    private profileKey?: string,
  ) {
    this.configured = Boolean(apiKey);
  }

  supports(platform: string): boolean {
    return Boolean(AYRSHARE_PLATFORMS[platform.toUpperCase()]);
  }

  async publish(input: SocialPublishInput): Promise<SocialPublishResult> {
    const slug = AYRSHARE_PLATFORMS[input.platform.toUpperCase()];
    if (!slug) {
      return {
        ok: false,
        error: `${input.platform} is not supported by Ayrshare — copy/paste from Admin → Social`,
      };
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${this.apiKey}`,
    };
    if (this.profileKey) {
      headers["Profile-Key"] = this.profileKey;
    }

    const body: Record<string, unknown> = {
      post: input.content,
      platforms: [slug],
    };
    if (input.mediaUrl) {
      body.mediaUrls = [input.mediaUrl];
    }
    // Schedule on Ayrshare only if still in the future; otherwise send now
    if (input.scheduledAt && input.scheduledAt.getTime() > Date.now() + 60_000) {
      body.scheduleDate = input.scheduledAt.toISOString();
    }

    try {
      const res = await fetch("https://api.ayrshare.com/api/post", {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => ({}))) as {
        id?: string;
        status?: string;
        posts?: { id?: string; status?: string; errors?: string[] }[];
        message?: string;
        errors?: string[] | { message?: string }[];
      };

      if (!res.ok) {
        const err =
          data.message ||
          (Array.isArray(data.errors)
            ? data.errors
                .map((e) => (typeof e === "string" ? e : e.message || JSON.stringify(e)))
                .join("; ")
            : null) ||
          `Ayrshare HTTP ${res.status}`;
        return { ok: false, error: err };
      }

      const postId = data.id || data.posts?.[0]?.id;
      const postErr = data.posts?.[0]?.errors?.join("; ");
      if (postErr) {
        return { ok: false, externalId: postId, error: postErr };
      }

      return { ok: true, externalId: postId };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : "Ayrshare request failed" };
    }
  }
}

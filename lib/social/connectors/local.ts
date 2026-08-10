import type { SocialConnector, SocialPublishInput, SocialPublishResult } from "@/lib/social/types";

/**
 * No live credentials — records success locally so editorial can still
 * approve/schedule in the CMS and copy captions manually.
 */
export class LocalSocialConnector implements SocialConnector {
  readonly name = "local";
  readonly configured = false;

  supports(_platform: string): boolean {
    void _platform;
    return true;
  }

  async publish(input: SocialPublishInput): Promise<SocialPublishResult> {
    return {
      ok: true,
      localOnly: true,
      externalId: `local-${input.platform.toLowerCase()}-${Date.now()}`,
      error: "No social connector configured — marked published in CMS only (copy caption to post manually)",
    };
  }
}

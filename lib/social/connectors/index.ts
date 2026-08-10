import { prisma } from "@/lib/db";
import { AyrshareConnector } from "@/lib/social/connectors/ayrshare";
import { LocalSocialConnector } from "@/lib/social/connectors/local";
import { getEnabledByDriver, getPrimaryIntegration } from "@/lib/integrations/store";
import type { SocialConnector } from "@/lib/social/types";

export type SocialConnectorStatus = {
  provider: string;
  configured: boolean;
  profileKeySet: boolean;
  hint: string;
};

export async function getSocialConnector(): Promise<SocialConnector> {
  const fromDb =
    (await getEnabledByDriver("social", "ayrshare")) ||
    (await getPrimaryIntegration("social"));

  const apiKey =
    (fromDb?.driver === "ayrshare" ? fromDb.secrets.apiKey : "") ||
    process.env.AYRSHARE_API_KEY ||
    (await prisma.setting.findUnique({ where: { key: "social.ayrshare.apiKey" } }))?.value ||
    "";
  const profileKey =
    (fromDb?.driver === "ayrshare" ? fromDb.secrets.profileKey : "") ||
    process.env.AYRSHARE_PROFILE_KEY ||
    (await prisma.setting.findUnique({ where: { key: "social.ayrshare.profileKey" } }))?.value ||
    undefined;

  const providerPref = (
    process.env.SOCIAL_PROVIDER ||
    (await prisma.setting.findUnique({ where: { key: "social.provider" } }))?.value ||
    "auto"
  ).toLowerCase();

  if ((providerPref === "ayrshare" || providerPref === "auto") && apiKey) {
    return new AyrshareConnector(apiKey, profileKey || undefined);
  }

  return new LocalSocialConnector();
}

export async function getSocialConnectorStatus(): Promise<SocialConnectorStatus> {
  const connector = await getSocialConnector();
  const fromDb = await getEnabledByDriver("social", "ayrshare");
  const profileKeySet = Boolean(
    fromDb?.secrets.profileKey ||
      process.env.AYRSHARE_PROFILE_KEY ||
      (await prisma.setting.findUnique({ where: { key: "social.ayrshare.profileKey" } }))?.value,
  );

  if (connector.configured) {
    return {
      provider: connector.name,
      configured: true,
      profileKeySet,
      hint: "Live posting enabled. Manage keys under Admin → Integrations (add / edit / disable / delete anytime).",
    };
  }

  return {
    provider: connector.name,
    configured: false,
    profileKeySet,
    hint: "Add an Ayrshare integration under Admin → Integrations. Until then, Approve works but posts stay CMS-only.",
  };
}

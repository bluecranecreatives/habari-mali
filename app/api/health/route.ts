import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAIProviderLabel } from "@/lib/ai";
import { getSocialConnectorStatus } from "@/lib/social/connectors";
import { listIntegrations } from "@/lib/integrations/store";
import { isEmailConfigured } from "@/lib/email";
import { isStripeConfigured } from "@/lib/billing/stripe";
import {
  allowBillingStub,
  hasRequiredProdSecrets,
  isProduction,
  storageMode,
} from "@/lib/env/runtime";

export async function GET() {
  let db = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    db = true;
  } catch {
    db = false;
  }

  let integrations: { slug: string; category: string; enabled: boolean; primary: boolean }[] = [];
  try {
    integrations = (await listIntegrations()).map((i) => ({
      slug: i.slug,
      category: i.category,
      enabled: i.isEnabled,
      primary: i.isPrimary,
    }));
  } catch {
    integrations = [];
  }

  const [aiLabel, social, emailLive, stripeLive] = await Promise.all([
    getAIProviderLabel().catch(() => process.env.AI_PROVIDER || "stub"),
    getSocialConnectorStatus().catch(() => ({
      provider: "local",
      configured: false,
      profileKeySet: false,
      hint: "",
    })),
    isEmailConfigured().catch(() => false),
    isStripeConfigured().catch(() => false),
  ]);

  return NextResponse.json({
    ok: db,
    db,
    production: isProduction(),
    readiness: {
      secrets: hasRequiredProdSecrets(),
      storage: storageMode(),
      billingStubAllowed: allowBillingStub(),
      stripe: stripeLive,
      email: emailLive,
    },
    providers: {
      ai: aiLabel,
      social: social.provider,
      socialLive: social.configured,
      openaiConfigured: Boolean(process.env.OPENAI_API_KEY),
      newsConfigured: Boolean(
        process.env.NEWS_API_KEY || process.env.GUARDIAN_API_KEY || process.env.NEWS_PROVIDER === "rss",
      ),
      emailConfigured: emailLive,
      adsConfigured: Boolean(process.env.NEXT_PUBLIC_ADSENSE_CLIENT),
      gaConfigured: Boolean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID),
      stripeConfigured: stripeLive,
      storage: storageMode(),
    },
    integrations,
  });
}

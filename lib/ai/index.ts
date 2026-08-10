import type { AIService } from "@/lib/ai/types";
import { StubProvider } from "@/lib/ai/stub";
import { AnthropicProvider, GeminiProvider, OpenAIProvider } from "@/lib/ai/providers";
import {
  getEnabledByDriver,
  getIntegrationBySlug,
  getPrimaryIntegration,
  listIntegrations,
} from "@/lib/integrations/store";

function buildFromDriver(driver: string, apiKey: string, model?: string): AIService | null {
  if (!apiKey) return null;
  switch (driver) {
    case "openai":
      return new OpenAIProvider(apiKey, model || process.env.AI_MODEL || "gpt-4o-mini");
    case "anthropic":
      return new AnthropicProvider(apiKey, model || "claude-3-5-sonnet-latest");
    case "gemini":
      return new GeminiProvider(apiKey, model || "gemini-1.5-flash");
    default:
      return null;
  }
}

/** Resolve AI by integration slug, driver, primary, or env fallback. */
export async function getAIService(preferredSlug?: string | null): Promise<AIService> {
  if (preferredSlug && preferredSlug !== "stub" && preferredSlug !== "auto") {
    const row = await getIntegrationBySlug(preferredSlug);
    if (row?.isEnabled && row.category === "ai") {
      const built = buildFromDriver(row.driver, row.secrets.apiKey || "", row.config.model);
      if (built) return built;
    }
    const byDriver = await getEnabledByDriver("ai", preferredSlug);
    if (byDriver) {
      const built = buildFromDriver(
        byDriver.driver,
        byDriver.secrets.apiKey || "",
        byDriver.config.model,
      );
      if (built) return built;
    }
  }

  const primary = await getPrimaryIntegration("ai");
  if (primary?.isEnabled) {
    const built = buildFromDriver(
      primary.driver,
      primary.secrets.apiKey || "",
      primary.config.model,
    );
    if (built) return built;
  }

  for (const driver of ["openai", "anthropic", "gemini"] as const) {
    const row = await getEnabledByDriver("ai", driver);
    if (row?.secrets.apiKey) {
      const built = buildFromDriver(row.driver, row.secrets.apiKey, row.config.model);
      if (built) return built;
    }
  }

  const provider = (process.env.AI_PROVIDER || "stub").toLowerCase();
  if (provider === "openai" && process.env.OPENAI_API_KEY) {
    return new OpenAIProvider(process.env.OPENAI_API_KEY, process.env.AI_MODEL || "gpt-4o-mini");
  }
  if (provider === "anthropic" && process.env.ANTHROPIC_API_KEY) {
    return new AnthropicProvider(
      process.env.ANTHROPIC_API_KEY,
      process.env.AI_MODEL || "claude-3-5-sonnet-latest",
    );
  }
  if (provider === "gemini" && process.env.GEMINI_API_KEY) {
    return new GeminiProvider(
      process.env.GEMINI_API_KEY,
      process.env.AI_MODEL || "gemini-1.5-flash",
    );
  }

  return new StubProvider();
}

export async function listAIProviderOptions() {
  const rows = await listIntegrations("ai");
  const options = rows
    .filter((r) => r.isEnabled)
    .map((r) => ({
      slug: r.slug,
      label: `${r.name}${r.isPrimary ? " (primary)" : ""}${r.secrets.apiKey ? "" : " — no key"}`,
      driver: r.driver,
      ready: Boolean(r.secrets.apiKey) || r.driver === "stub",
    }));

  options.push({ slug: "stub", label: "Built-in stub (no API)", driver: "stub", ready: true });
  options.push({ slug: "auto", label: "Auto (primary / env)", driver: "auto", ready: true });
  return options;
}

export async function getAIProviderLabel(): Promise<string> {
  const primary = await getPrimaryIntegration("ai");
  if (primary?.isEnabled && (primary.secrets.apiKey || primary.driver === "stub")) {
    return `${primary.driver} (${primary.name})`;
  }
  const env = (process.env.AI_PROVIDER || "stub").toLowerCase();
  if (env !== "stub") return `${env} (env)`;
  return "stub";
}

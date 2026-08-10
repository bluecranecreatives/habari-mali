import type { EmailProvider } from "@/lib/email/types";
import { getEnabledByDriver, getPrimaryIntegration } from "@/lib/integrations/store";

export type { EmailProvider } from "@/lib/email/types";

class ResendProvider implements EmailProvider {
  constructor(
    private apiKey: string,
    private from: string,
  ) {}
  async send(opts: { to: string; subject: string; html: string }) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: this.from,
        to: opts.to,
        subject: opts.subject,
        html: opts.html,
      }),
    });
    if (!res.ok) {
      return { ok: false, error: await res.text() };
    }
    const data = (await res.json()) as { id?: string };
    return { ok: true, id: data.id };
  }
}

class StubEmailProvider implements EmailProvider {
  async send(opts: { to: string; subject: string; html: string }) {
    console.info("[email:stub]", opts.to, opts.subject);
    return { ok: true, id: `stub-${Date.now()}` };
  }
}

export async function getEmailProvider(): Promise<EmailProvider> {
  const fromDb =
    (await getEnabledByDriver("email", "resend")) ||
    (await getPrimaryIntegration("email"));

  if (fromDb?.driver === "resend" && fromDb.secrets.apiKey) {
    return new ResendProvider(
      fromDb.secrets.apiKey,
      fromDb.config.from || process.env.EMAIL_FROM || "editorial@medinsight.news",
    );
  }

  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || "editorial@medinsight.news";
  if (key) return new ResendProvider(key, from);
  return new StubEmailProvider();
}

/** True when outbound mail will actually leave the box (not stub). */
export async function isEmailConfigured(): Promise<boolean> {
  const fromDb =
    (await getEnabledByDriver("email", "resend")) ||
    (await getPrimaryIntegration("email"));
  if (fromDb?.driver === "resend" && fromDb.secrets.apiKey) return true;
  return Boolean(process.env.RESEND_API_KEY);
}

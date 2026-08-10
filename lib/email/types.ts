export interface EmailProvider {
  send(opts: {
    to: string;
    subject: string;
    html: string;
  }): Promise<{ ok: boolean; id?: string; error?: string }>;
}

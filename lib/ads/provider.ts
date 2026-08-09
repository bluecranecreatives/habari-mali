export type AdSlot = "HEADER" | "LEADERBOARD" | "IN_ARTICLE" | "SIDEBAR" | "MOBILE";

export interface AdProvider {
  getClientId(): string | null;
  isEnabled(): boolean;
}

export class AdSenseProvider implements AdProvider {
  constructor(private clientId: string) {}
  getClientId() {
    return this.clientId;
  }
  isEnabled() {
    return Boolean(this.clientId);
  }
}

export class StubAdProvider implements AdProvider {
  getClientId() {
    return null;
  }
  isEnabled() {
    return false;
  }
}

export function getAdProvider(): AdProvider {
  const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
  if (client) return new AdSenseProvider(client);
  return new StubAdProvider();
}

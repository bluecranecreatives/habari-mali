import { LegalPage } from "@/components/marketing/legal-page";

export const metadata = { title: "Investment Disclaimer" };

export default function InvestmentDisclaimerPage() {
  return (
    <LegalPage title="Investment Disclaimer">
      <p>
        Habari Mali content is for news and educational purposes only. It is not professional
        investment, legal, tax, or financial advice, and it is not an offer to buy or sell any
        security, property, or other asset. Never make a financial decision solely because of
        something you read on this site.
      </p>
      <p>
        Property values, rents, share prices, and yields can fall as well as rise. Past performance
        is not a reliable guide to future results. Always seek advice from a qualified professional
        licensed in your jurisdiction before acting.
      </p>
    </LegalPage>
  );
}

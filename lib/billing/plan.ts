/** Habari Mali Plus — small fee, soft advantages. News stays free. */
export const PLUS_PLAN = {
  id: "plus",
  name: "Habari Mali Plus",
  /** Display price — Stripe Price ID comes from env/integration */
  priceLabel: "$4.99",
  intervalLabel: "month",
  currency: "usd",
  amountCents: 499,
  tagline: "Support the newsroom. Read with fewer ads. Get extras early.",
  perks: [
    {
      title: "Fewer ads",
      detail: "We hide sidebar and in-article ad slots while you’re an active member.",
    },
    {
      title: "Early fiction episodes",
      detail: "Binge new serial episodes before they’re unlocked for everyone.",
    },
    {
      title: "Member badge & continue reading",
      detail: "A quiet Plus mark on your edition and priority on the fiction shelf.",
    },
    {
      title: "Support independent coverage",
      detail: "A small fee that helps keep property and business news free for everyone else.",
    },
  ],
} as const;

export const MEMBER_COOKIE = "mi_plus";

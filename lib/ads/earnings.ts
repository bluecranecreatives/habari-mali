export function estimatedEarnings(opts: {
  impressions: number;
  clicks: number;
  cpmRate: number;
  cpcRate: number;
}) {
  const fromCpm = (opts.impressions / 1000) * opts.cpmRate;
  const fromCpc = opts.clicks * opts.cpcRate;
  // Use the higher of CPM-modeled or CPC-modeled for opportunity view,
  // and also expose blended (sum) for direct-sold hybrid deals.
  return {
    cpmRevenue: roundMoney(fromCpm),
    cpcRevenue: roundMoney(fromCpc),
    blendedRevenue: roundMoney(fromCpm + fromCpc),
    ctr: opts.impressions > 0 ? roundMoney((opts.clicks / opts.impressions) * 100) : 0,
  };
}

function roundMoney(n: number) {
  return Math.round(n * 100) / 100;
}

export function formatUsd(n: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(n);
}

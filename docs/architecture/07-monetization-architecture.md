# Habari Mali — Monetization Architecture

## Channels

- Display ads (AdSense initially, Ad Manager later)
- Direct / premium placements
- Sponsored articles & categories (clearly labeled)
- Newsletter sponsorship
- Affiliate / lead gen hooks
- Directory featured listings & job listings (schema-ready)

## Ad slots

`HeaderAd`, `Leaderboard`, `InArticleAd`, `SidebarAd`, `MobileAd` — consent-aware, UX-preserving density.

## Abstraction

`AdProvider` interface: AdSense implementation when `NEXT_PUBLIC_ADSENSE_CLIENT` set; otherwise empty/placeholder slot in admin preview only (no fake revenue).

## Labeling

`isSponsored` / `SponsoredContent` → visible “Sponsored” badge; schema `isAccessibleForFree` / advertising metadata as appropriate.

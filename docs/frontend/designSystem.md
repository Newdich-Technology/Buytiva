# Buytiva design system

The canonical cross-platform design specification is
[`design/buytivaDesignTokens.json`](../../design/buytivaDesignTokens.json).
Run `pnpm design:tokens` to generate web CSS and Flutter color constants.
Never edit generated token files by hand.

## Brand and themes

Buytiva is a premium procurement marketplace: confident, trustworthy, and
clear. Use principal blue `#0058A3`; keep yellow `#FFD329` to selected actions
and accents, with dark navy text on yellow. Do not use yellow body text on white.

| Semantic role | Light | Dark |
|---|---|---|
| Canvas | `#F8FAFC` | `#080F1C` |
| Primary surface | `#FFFFFF` | `#0F1B2D` |
| Secondary surface | `#F1F5F9` | `#14243A` |
| Elevated surface | `#FFFFFF` | `#1A2B42` |
| Primary text | `#0F172A` | `#F1F5F9` |
| Secondary text | `#475569` | `#CBD5E1` |
| Muted text | `#64748B` | `#94A3B8` |
| Border | `#E2E8F0` | `#24364D` |
| Primary action | `#0058A3` | `#4783C6` |
| Action hover | `#004887` | `#72A5E0` |

Use semantic success, warning, error, and information colors consistently,
always alongside readable status labels. Legacy accent aliases remain only for
compatibility with existing illustrations; do not introduce new accent colors.
Prefer borders over shadows except meaningful floating elevation.

## Typography and icons

- Manrope for headings (700), display (800), and financial figures (700).
- Inter for body (400), navigation (500), labels (500), and buttons (600).
- IBM Plex Mono sparingly for transaction IDs and technical metadata.
- Phosphor is the sole interface icon family: regular for controls and filled
  for selected navigation. Use platform-native Svelte and Flutter packages.

Keep captions at 12px or larger, body text 14–16px, and tabular financial
numerals. Display headings scale down responsively. Do not use emojis, mix
unrelated icon libraries, add decorative gradients, or over-round cards.

## Layout, interaction and accessibility

Use the 4px spacing scale. Desktop content padding is 24–32px; mobile is
16–20px. Inputs and buttons use an 8px radius; standard cards 12px; dialogs
16px. Interactive targets are at least 44px. Keep labels visible, keyboard
focus clear, and reduced-motion preferences respected.

Light is the default. Persist light, dark, and system theme choices and apply
them consistently to navigation, forms, dialogs, tables and dashboards. Resolve
the stored choice before first paint. Support 320px through large-desktop
layouts with intentional mobile navigation, wrapping controls and locally
scrollable data tables instead of clipping the page.

Offline role demos contain fictional, resettable data only. They are not real
authentication, persisted orders, payment state, balances, refunds, or payouts.

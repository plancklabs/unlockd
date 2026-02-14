# CLAUDE.md - Unlockd

## Project Overview

Unlockd is a Polkadot vesting dashboard that shows users their vesting schedules, claim history, and allows them to claim vested tokens. It supports Polkadot and Kusama networks with real on-chain data from Dedot, wallet connection via LunoKit, claim history from Subscan, and live USD pricing from CoinGecko.

## Tech Stack

- **Framework**: Next.js 15.3.2 (App Router, webpack — NOT Turbopack due to Dedot ESM bug)
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS 4 + shadcn/ui (new-york style)
- **Polkadot Client**: [Dedot](https://github.com/dedotdev/dedot) v1.0.2 (NOT @polkadot/api)
- **Wallet**: LunoKit 0.0.12-beta.3 (`@luno-kit/react` for hooks, `@luno-kit/ui` for modals)
- **State Management**: React Context API + hooks + TanStack Query v5
- **Fonts**: Inter (body) + Manrope (headings)
- **Package Manager**: npm

## Directory Structure

```
app/
  (landing)/              # Marketing/landing pages (/ route)
  app/                    # Dashboard pages (/app, /app/vesting)
  api/
    price/                # CoinGecko proxy (GET /api/price?ids=polkadot)
    subscan/[...path]/    # Subscan proxy (POST /api/subscan/{network}/{endpoint})
  layout.tsx              # Root layout with provider tree
components/
  app/                    # Dashboard components (circular-progress, history-sheet, connect-prompt, skeletons)
  layout/                 # Headers (app-header, landing-header), footer
  sections/               # Landing page sections (hero, features, FAQ)
  ui/                     # shadcn/ui base components — don't modify directly
  wallet/                 # Wallet components (wallet-provider, connect-button, chain-selector)
  theme-provider.tsx      # next-themes wrapper
config/
  wallet.ts               # LunoKit config (chains: polkadot + kusama, connectors: polkadotjs, talisman, subwallet)
context/
  client.tsx              # DedotClient<PolkadotApi> provider + useClient() hook
hooks/
  use-vesting.ts          # Core: queries vesting pallet, calculates schedules, progress, dates
  use-claim-vesting.ts    # Claims vested tokens via vesting.vest() extrinsic
  use-chain-token.ts      # Chain symbol, decimals, denominations, existential deposit
  use-token-price.ts      # Live USD price from CoinGecko (60s refresh)
  use-vesting-history.ts  # Past vest claims from Subscan
  use-mobile.ts           # Responsive breakpoint hook
lib/
  denominations.ts        # DOT/KSM denomination conversions (toPlanck, fromPlanck)
  schedule-labels.ts      # localStorage-based schedule naming
  api/subscan.ts          # Subscan API client (fetchVestingHistory)
  utils.ts                # cn() utility (clsx + tailwind-merge)
```

## Provider Hierarchy (app/layout.tsx)

```
ThemeProvider → WalletProvider → ClientProvider → {children} + <Toaster />
```

- **ThemeProvider**: next-themes (light/dark mode)
- **WalletProvider**: LunoKit + TanStack QueryClient
- **ClientProvider**: Manages DedotClient WebSocket connection, reactive to chain switching

## Commands

```bash
npm run dev       # Start dev server (webpack, default port 3000)
npm run build     # Production build
npm start         # Start production server
npm run lint      # Run ESLint
```

## Important Gotchas

1. **Dedot, not polkadot-js** — Uses Dedot as Polkadot client. Do NOT import from `@polkadot/api`.
2. **LunoKit imports** — Hooks (`useAccount`, `useChain`, `useSwitchChain`, `useSendTransaction`) from `@luno-kit/react`. Modal hooks (`useConnectModal`, `useAccountModal`) from `@luno-kit/ui`. The `open` function (not `openConnectModal`).
3. **LunoKit CSS required** — `@import "@luno-kit/ui/styles.css"` MUST be in globals.css or LunoKit modals will be invisible (uses `luno:` prefixed Tailwind classes).
4. **useSendTransaction API** — Takes `{ extrinsic }` object, not raw extrinsic. Use `sendTransactionAsync({ extrinsic })` for promise-based flow.
5. **Subscan API** — List endpoints use v2 (`/api/v2/scan/extrinsics`), detail endpoint uses v1 (`/api/scan/extrinsic`). The proxy at `/api/subscan/{network}/{path}` forwards to `https://{network}.api.subscan.io/api/{path}` — client includes version in path.
6. **Tailwind 4** — Uses `@tailwindcss/postcss` v4. No `tailwind.config.ts` file.
7. **shadcn/ui** — Components in `components/ui/`. Add new ones via `npx shadcn@latest add <component>`.
8. **Vesting query** — `client.query.vesting.vesting(address)` returns `Option<Vec<VestingInfo>>`. Returns `undefined` when no active vesting exists (already claimed schedules are removed from on-chain storage).
9. **Block time** — Polkadot uses 6 second blocks (6000ms).
10. **Address format** — Wallet extensions provide generic SS58 (prefix 42, starts with "5"). LunoKit converts to chain-specific format (Polkadot prefix 0 starts with "1", Kusama prefix 2).
11. **Suppress hydration warning** — `<body>` tag needs `suppressHydrationWarning` because browser extensions inject attributes.

## Theme / Colors

- **Primary**: `#7B3FE4` (light), `#a855f7` (dark)
- **Background**: `#FDFBFF` (light), `#100C14` (dark)
- **Card dark**: `#1E1A2A`
- **LunoKit modal dark**: `#1E1A2A` background, `#2d2640` surface

## Environment Variables

```
SUBSCAN_API_KEY=          # Optional — increases Subscan rate limits
COINGECKO_API_KEY=        # Optional — for CoinGecko pro tier
```

## Key Architecture Notes

- Dashboard shows 3 states: active vesting (progress + claim), completed vesting (history from Subscan), or no vesting
- Schedule labels persist in localStorage with key pattern `unlockd-labels-{chainId}-{address}-{index}`
- CoinGecko price proxy caches for 60 seconds server-side
- Subscan proxy routes through `/api/subscan/` to avoid CORS
- Chain switching is reactive: ClientProvider reconnects Dedot → hooks re-fetch automatically

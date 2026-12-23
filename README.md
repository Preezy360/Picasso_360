# Hydrogen template: Demo Store

Hydrogen is Shopify’s stack for headless commerce. Hydrogen is designed to dovetail with [Remix](https://remix.run/), Shopify’s full stack web framework. This template contains a **full-featured setup** of components, queries and tooling to get started with Hydrogen.

[Check out Hydrogen docs](https://shopify.dev/custom-storefronts/hydrogen)
[Get familiar with Remix](https://remix.run/docs/en/v1)

## What's included

- Remix
- Hydrogen
- Oxygen
- Shopify CLI
- ESLint
- Prettier
- GraphQL generator
- TypeScript and JavaScript flavors
- Tailwind CSS (via PostCSS)
- Full-featured setup of components and routes

## Getting started

**Requirements:**

- Node.js version 16.14.0 or higher

```bash
npm create @shopify/hydrogen@latest -- --template demo-store
```

Remember to update `.env` with your shop's domain and Storefront API token!

## Building for production

```bash
npm run build
```

## AI market and Workspace integrations

The repository includes an MCP configuration at `.github/copilot-mcp.yml`:

- Binance market data: public candle, ticker, and order-book tools.
- Binance account/trading tools: requires `BINANCE_API_KEY` and `BINANCE_API_SECRET`.
- Google Workspace: Gmail, Calendar, Drive, and Docs tools require a Google OAuth desktop client.

Use repository Actions/Agents secrets for credentials; never commit API keys or OAuth
tokens. The Google setup requires an OAuth consent screen and a user sign-in, so it
must be completed interactively with the Google account `preezy360@gmail.com`.

Live public market data is available at `/api/bitcoin-market`.
Live finance news is available at `/api/finance-news`.

## Local development

```bash
npm run dev
```

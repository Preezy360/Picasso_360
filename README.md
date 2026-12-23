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

- Node.js version 20 or higher

```bash
npm create @shopify/hydrogen@latest -- --template demo-store
```

Remember to update `.env` with your shop's domain and Storefront API token!

## Building for production

```bash
npm run build
```

## AI market and Workspace integrations

The repository includes a read-only MCP server at `mcp/market-data-server.mjs` for
Binance candles and recent finance headlines. It does not need API credentials and
does not expose trading tools.

To enable it for Copilot cloud agent, open repository **Settings → Copilot → MCP
servers**, paste this JSON configuration, and save:

```json
{
  "mcpServers": {
    "picasso-market-data": {
      "type": "local",
      "command": "node",
      "args": ["mcp/market-data-server.mjs"],
      "tools": ["get_binance_candles", "get_finance_news"]
    }
  }
}
```

GitHub stores this configuration in repository settings; it is not loaded from a
configuration file in the repository. Copilot cloud agent can invoke enabled MCP
tools autonomously, so this server deliberately exposes only public, read-only data.

Google Workspace account linking requires interactive Google OAuth. Copilot cloud
agent repository MCP settings do not support remote OAuth servers, and personal MCP
servers support key-based authentication only. Connect Google Workspace from a local
MCP-compatible IDE/client that can complete the OAuth sign-in instead. Never commit
OAuth tokens, client secrets, or Binance API credentials.

Live public market data is available at `/api/bitcoin-market`.
Live finance news is available at `/api/finance-news`.

## Local development

```bash
npm run dev
```

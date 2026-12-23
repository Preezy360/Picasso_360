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
servers support key-based authentication only. For Claude Code, configure the local
Workspace MCP server:

1. In Google Cloud Console, select or create a project, enable the Gmail, Drive,
   Calendar, and Docs APIs, configure the OAuth consent screen, and create a Desktop
   app OAuth client. If the consent screen is External and still in Testing, add the
   Google account you intend to use as a test user.
2. Save the downloaded OAuth client JSON locally as
   `~/.config/workspace-mcp/client_secret.json`; restrict the directory to mode `700`
   and the file to `600`. Do not put this file in the repository or paste its
   contents into chat.
3. Run this command in a terminal and keep it open:

   ```bash
   env -u GOOGLE_OAUTH_CLIENT_ID -u GOOGLE_OAUTH_CLIENT_SECRET \
     PORT=8000 WORKSPACE_MCP_HOST=127.0.0.1 MCP_ENABLE_OAUTH21=true \
     GOOGLE_CLIENT_SECRET_PATH="$HOME/.config/workspace-mcp/client_secret.json" \
     GOOGLE_OAUTH_REDIRECT_URI=http://localhost:8000/oauth2callback \
     OAUTHLIB_INSECURE_TRANSPORT=1 \
     uvx workspace-mcp --transport streamable-http --tool-tier core \
       --tools gmail drive calendar docs --disabled-tools manage_event
   ```

4. In another terminal, register it with Claude Code:

   ```bash
   claude mcp add --scope user --transport http workspace-mcp http://localhost:8000/mcp
   ```

5. In Claude Code, run `/mcp`, sign in to the intended Google account, and verify
   with a read-only request such as listing calendars.

The `core` tier includes document edits, Drive creation, and sending email as
requested. The Calendar `manage_event` tool is disabled because it combines event
creation, editing, and deletion; calendar data remains readable. Never commit OAuth
tokens, client secrets, or Binance API credentials.

Live public market data is available at `/api/bitcoin-market`.
Live finance news is available at `/api/finance-news`.

## Local development

```bash
npm run dev
```

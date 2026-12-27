<!-- SPDX-FileCopyrightText: 2026 nyxgoober <nyxgoober@duck.com> -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->

# AgentCord

A stateless MCP server on Cloudflare Workers that exposes Discord guild, channel,
message, role, moderation and auto-moderation tools through a bot token.

## Requirements

Node 20+ and npm. Deploy from a desktop/laptop — Wrangler's `workerd` binary has
no Android build, and `node_modules/.bin` symlinks are not supported on
`/storage/emulated/0`.

## Setup

```sh
npm install
cp .dev.vars.example .dev.vars   # local dev only; fill in both values
npm run dev
```

For a deployed Worker, set the two secrets instead of using `.dev.vars`:

```sh
npx wrangler secret put DISCORD_BOT_TOKEN
npx wrangler secret put MCP_SECRET
npm run deploy
```

Both are required. `MCP_SECRET` is the Bearer token clients must send. Rotate it
if it was ever used in a URL.

## Client configuration

Endpoint: `https://<your-worker>.<subdomain>.workers.dev/mcp`
Header: `Authorization: Bearer <MCP_SECRET>`

OpenCode (`opencode.jsonc`):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "discord": {
        "type": "remote",
        "url": "https://<your-worker>.<subdomain>.workers.dev/mcp",
        "oauth": false,
        "headers": { "Authorization": "Bearer {env:MCP_SECRET}" }
      }
    }
  }
}
```

## Confirmations

`get_*`, `list_*` and `read_*` tools are marked `readOnlyHint`, so clients can
run them without asking. Everything else is a write. These are hints: the client
decides, so you may need to set read-only tools to "always allow" in its settings.

## Layout

```
index.ts          Worker entry: Bearer check, handler factory, routing
src/client.ts     Discord API client with 429/5xx retries
src/util.ts       Shared types, schemas, tool registration wrapper
src/perms.ts      Discord permission flags and bit helpers
src/format.ts     Compact output, readable errors, secret redaction
src/tools/        One module per tool group, plus descriptions.ts
```

`npm run typecheck` checks the whole project without emitting files.

## License

AGPL-3.0-or-later — see [LICENSE](LICENSE) for the full text.

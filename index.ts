// SPDX-FileCopyrightText: 2026 nyxgoober <nyxgoober@duck.com>
// SPDX-License-Identifier: AGPL-3.0-or-later

import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler, getMcpAuthContext } from "agents/mcp/server";
import { makeClient } from "./src/client";
import { registerAll } from "./src/tools";
import type { Env } from "./src/util";

/** SDK v2 wants a factory: a fresh server is built for every request. */
function createServer() {
  const props = getMcpAuthContext()?.props as { discordToken?: string } | undefined;
  if (!props?.discordToken) throw new Error("DISCORD_BOT_TOKEN is not configured");

  const server = new McpServer({ name: "AgentCord", version: "0.3.0" });
  registerAll(server, makeClient(props.discordToken));
  return server;
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    if (!env.MCP_SECRET) {
      return new Response("Server misconfigured: MCP_SECRET is not set", { status: 500 });
    }

    if (request.headers.get("Authorization") !== `Bearer ${env.MCP_SECRET}`) {
      return new Response("Unauthorized", {
        status: 401,
        headers: { "WWW-Authenticate": "Bearer" },
      });
    }

    const url = new URL(request.url);
    if (url.pathname !== "/mcp") {
      return new Response("Not found", { status: 404 });
    }

    const handler = createMcpHandler(createServer, {
      route: "/mcp",
      // Pass the per-request token into the factory via the documented
      // auth context, so no credential lives at module scope.
      authContext: { props: { discordToken: env.DISCORD_BOT_TOKEN } },
    });
    return handler(request, env, ctx);
  },
};

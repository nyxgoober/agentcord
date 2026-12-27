// SPDX-FileCopyrightText: 2026 nyxgoober <nyxgoober@duck.com>
// SPDX-License-Identifier: AGPL-3.0-or-later

import { z } from "zod";
import { message, tidy } from "../format";
import { type Call, type ToolServer, gid, makeT, query } from "../util";

export function register(server: ToolServer, call: Call) {
  const t = makeT(server);

  t("get_guild", { guild_id: gid }, async ({ guild_id }) => {
    const g = await call("GET", `/guilds/${guild_id}?with_counts=true`);
    if (g.error !== undefined) return g;
    // The full lists have their own tools; counts keep this readable.
    const { roles, emojis, stickers, ...rest } = g;
    return { ...rest, role_count: roles?.length, emoji_count: emojis?.length, sticker_count: stickers?.length };
  });

  t("get_member", { guild_id: gid, user_id: z.string() }, ({ guild_id, user_id }) =>
    call("GET", `/guilds/${guild_id}/members/${user_id}`)
  );

  // Needs the Server Members intent enabled in the Developer Portal
  t(
    "list_members",
    {
      guild_id: gid,
      limit: z.number().int().min(1).max(1000).default(100),
      after: z.string().optional().describe("User ID to page after"),
    },
    async ({ guild_id, limit, after }) => {
      const r = await call("GET", `/guilds/${guild_id}/members?${query({ limit, after })}`);
      if (!Array.isArray(r)) return r;
      return r.map((m) => ({
        id: m.user?.id,
        username: m.user?.username,
        nick: m.nick,
        roles: m.roles,
        joined_at: m.joined_at,
        timeout_until: m.communication_disabled_until,
        bot: m.user?.bot ?? false,
      }));
    }
  );

  // Needs the Message Content intent to see text
  t(
    "read_messages",
    {
      channel_id: z.string(),
      limit: z.number().int().min(1).max(100).default(50),
      before: z.string().optional(),
      after: z.string().optional(),
      raw: z.boolean().default(false)
        .describe("Return all Discord message fields instead of a compact summary"),
    },
    async ({ channel_id, limit, before, after, raw }) => {
      const r = await call("GET", `/channels/${channel_id}/messages?${query({ limit, before, after })}`);
      if (!Array.isArray(r)) return r;
      if (raw) return tidy(r);

      return r.map(message);
    }
  );

  // Needs View Audit Log permission
  t(
    "get_audit_log",
    {
      guild_id: gid,
      user_id: z.string().optional().describe("Filter by who did the action"),
      action_type: z.number().int().optional().describe("Audit log event type number"),
      limit: z.number().int().min(1).max(100).default(50),
      before: z.string().optional(),
    },
    ({ guild_id, user_id, action_type, limit, before }) =>
      call(
        "GET",
        `/guilds/${guild_id}/audit-logs?${query({ limit, user_id, action_type, before })}`
      )
  );
}

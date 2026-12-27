// SPDX-FileCopyrightText: 2026 nyxgoober <nyxgoober@duck.com>
// SPDX-License-Identifier: AGPL-3.0-or-later

import { z } from "zod";
import { type Call, type ToolServer, reason, gid, uid, clean, makeT } from "../util";

export function register(server: ToolServer, call: Call) {
  const t = makeT(server);

  t(
    "timeout_member",
    {
      guild_id: gid,
      user_id: uid,
      minutes: z.number().int().min(0).max(40320).describe("0 clears the timeout; max 28 days"),
      reason,
    },
    ({ guild_id, user_id, minutes, reason }) =>
      call(
        "PATCH",
        `/guilds/${guild_id}/members/${user_id}`,
        {
          communication_disabled_until:
            minutes === 0 ? null : new Date(Date.now() + minutes * 60_000).toISOString(),
        },
        reason
      )
  );

  t(
    "kick_member",
    { guild_id: gid, user_id: uid, reason },
    ({ guild_id, user_id, reason }) =>
      call("DELETE", `/guilds/${guild_id}/members/${user_id}`, undefined, reason)
  );

  t(
    "ban_member",
    {
      guild_id: gid,
      user_id: uid,
      delete_message_seconds: z.number().int().min(0).max(604800).default(0)
        .describe("Delete this much of their recent messages (max 7 days)"),
      reason,
    },
    ({ guild_id, user_id, delete_message_seconds, reason }) =>
      call("PUT", `/guilds/${guild_id}/bans/${user_id}`, { delete_message_seconds }, reason)
  );

  t(
    "unban_member",
    { guild_id: gid, user_id: uid, reason },
    ({ guild_id, user_id, reason }) =>
      call("DELETE", `/guilds/${guild_id}/bans/${user_id}`, undefined, reason)
  );

  t(
    "edit_member",
    {
      guild_id: gid,
      user_id: uid,
      nick: z.string().min(1).max(32).nullable().optional().describe("null removes the nickname"),
      roles: z.array(z.string()).optional().describe("Full role list; replaces existing roles"),
      reason,
    },
    ({ guild_id, user_id, nick, roles, reason }) =>
      call("PATCH", `/guilds/${guild_id}/members/${user_id}`, clean({ nick, roles }), reason)
  );
}

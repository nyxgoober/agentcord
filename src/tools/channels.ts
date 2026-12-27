// SPDX-FileCopyrightText: 2026 nyxgoober <nyxgoober@duck.com>
// SPDX-License-Identifier: AGPL-3.0-or-later

import { z } from "zod";
import { channelType } from "../format";
import { bits, names } from "../perms";
import {
  type Call,
  type ToolServer,
  reason,
  gid,
  cid,
  permNames,
  clean,
  makeT,
} from "../util";

/** Turn raw permission bitfields into readable name lists. */
const decode = (ch: any) =>
  ch && Array.isArray(ch.permission_overwrites)
    ? {
        ...ch,
        type_name: channelType(ch.type),
        permission_overwrites: ch.permission_overwrites.map((o: any) => ({
          id: o.id,
          type: o.type === 0 ? "role" : "member",
          allow: names(o.allow),
          deny: names(o.deny),
        })),
      }
    : ch;

const fields = {
  name: z.string().min(1).max(100).optional(),
  topic: z.string().max(1024).nullable().optional(),
  parent_id: z.string().nullable().optional().describe("Category ID, null to remove from category"),
  position: z.number().int().optional(),
  nsfw: z.boolean().optional(),
  rate_limit_per_user: z.number().int().min(0).max(21600).optional().describe("Slowmode seconds"),
  bitrate: z.number().int().optional().describe("Voice bitrate in bps"),
  user_limit: z.number().int().min(0).max(99).optional().describe("Voice user limit, 0 = none"),
  rtc_region: z.string().nullable().optional(),
  default_auto_archive_duration: z.number().int().optional().describe("Minutes: 60, 1440, 4320, 10080"),
};

export function register(server: ToolServer, call: Call) {
  const t = makeT(server);

  t("list_channels", { guild_id: gid }, async ({ guild_id }) => {
    const r = await call("GET", `/guilds/${guild_id}/channels`);
    if (!Array.isArray(r)) return r;
    return r
      .sort((a, b) => a.position - b.position)
      .map((c) => ({ id: c.id, name: c.name, type: c.type, type_name: channelType(c.type), parent_id: c.parent_id, position: c.position }));
  });

  t("get_channel", { channel_id: cid }, async ({ channel_id }) =>
    decode(await call("GET", `/channels/${channel_id}`))
  );

  t(
    "create_channel",
    {
      guild_id: gid,
      ...fields,
      name: z.string().min(1).max(100),
      type: z.number().int().default(0).describe("0 text, 2 voice, 4 category, 5 announcement, 13 stage, 15 forum"),
      reason,
    },
    ({ guild_id, reason, ...rest }) =>
      call("POST", `/guilds/${guild_id}/channels`, clean(rest), reason)
  );

  t(
    "edit_channel",
    { channel_id: cid, ...fields, reason },
    ({ channel_id, reason, ...rest }) =>
      call("PATCH", `/channels/${channel_id}`, clean(rest), reason)
  );

  t(
    "delete_channel",
    { channel_id: cid, reason },
    ({ channel_id, reason }) => call("DELETE", `/channels/${channel_id}`, undefined, reason)
  );

  t(
    "reorder_channels",
    {
      guild_id: gid,
      channels: z
        .array(
          z.object({
            id: z.string(),
            position: z.number().int().optional(),
            parent_id: z.string().nullable().optional(),
          })
        )
        .describe("Channels to move; only listed ones change"),
      reason,
    },
    ({ guild_id, channels, reason }) =>
      call("PATCH", `/guilds/${guild_id}/channels`, channels.map(clean), reason)
  );

  t(
    "set_channel_overwrite",
    {
      channel_id: cid,
      target_id: z.string().describe("Role or member ID. @everyone role ID = guild ID"),
      target_type: z.enum(["role", "member"]),
      allow: permNames.default([]),
      deny: permNames.default([]),
      reason,
    },
    ({ channel_id, target_id, target_type, allow, deny, reason }) =>
      call(
        "PUT",
        `/channels/${channel_id}/permissions/${target_id}`,
        { type: target_type === "role" ? 0 : 1, allow: bits(allow), deny: bits(deny) },
        reason
      )
  );

  t(
    "delete_channel_overwrite",
    { channel_id: cid, target_id: z.string(), reason },
    ({ channel_id, target_id, reason }) =>
      call("DELETE", `/channels/${channel_id}/permissions/${target_id}`, undefined, reason)
  );
}

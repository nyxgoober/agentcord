// SPDX-FileCopyrightText: 2026 nyxgoober <nyxgoober@duck.com>
// SPDX-License-Identifier: AGPL-3.0-or-later

import { z } from "zod";
import { bits, names } from "../perms";
import {
  type Call,
  type ToolServer,
  reason,
  gid,
  rid,
  permNames,
  clean,
  makeT,
  toColor,
} from "../util";

export function register(server: ToolServer, call: Call) {
  const t = makeT(server);

  t("list_roles", { guild_id: gid }, async ({ guild_id }) => {
    const r = await call("GET", `/guilds/${guild_id}/roles`);
    if (!Array.isArray(r)) return r;
    return r
      .sort((a, b) => b.position - a.position)
      .map((x) => ({
        id: x.id,
        name: x.name,
        position: x.position,
        color: "#" + x.color.toString(16).padStart(6, "0"),
        hoist: x.hoist,
        mentionable: x.mentionable,
        managed: x.managed,
        permissions: names(x.permissions),
      }));
  });

  t(
    "create_role",
    {
      guild_id: gid,
      name: z.string().max(100).optional(),
      permissions: permNames.optional(),
      color: z.union([z.string(), z.number()]).optional().describe('"#rrggbb" or int'),
      hoist: z.boolean().optional(),
      mentionable: z.boolean().optional(),
      reason,
    },
    ({ guild_id, reason, permissions, color, ...rest }) =>
      call(
        "POST",
        `/guilds/${guild_id}/roles`,
        clean({ ...rest, permissions: permissions && bits(permissions), color: toColor(color) }),
        reason
      )
  );

  t(
    "edit_role",
    {
      guild_id: gid,
      role_id: rid,
      name: z.string().max(100).optional(),
      permissions: permNames.optional().describe("REPLACES the full set. Call list_roles first."),
      color: z.union([z.string(), z.number()]).optional(),
      hoist: z.boolean().optional(),
      mentionable: z.boolean().optional(),
      reason,
    },
    ({ guild_id, role_id, reason, permissions, color, ...rest }) =>
      call(
        "PATCH",
        `/guilds/${guild_id}/roles/${role_id}`,
        clean({ ...rest, permissions: permissions && bits(permissions), color: toColor(color) }),
        reason
      )
  );

  t(
    "move_role",
    { guild_id: gid, role_id: rid, position: z.number().int().min(1), reason },
    ({ guild_id, role_id, position, reason }) =>
      call("PATCH", `/guilds/${guild_id}/roles`, [{ id: role_id, position }], reason)
  );

  t(
    "delete_role",
    { guild_id: gid, role_id: rid, reason },
    ({ guild_id, role_id, reason }) =>
      call("DELETE", `/guilds/${guild_id}/roles/${role_id}`, undefined, reason)
  );

  t(
    "set_member_role",
    {
      guild_id: gid,
      user_id: z.string(),
      role_id: rid,
      action: z.enum(["add", "remove"]),
      reason,
    },
    ({ guild_id, user_id, role_id, action, reason }) =>
      call(
        action === "add" ? "PUT" : "DELETE",
        `/guilds/${guild_id}/members/${user_id}/roles/${role_id}`,
        undefined,
        reason
      )
  );
}

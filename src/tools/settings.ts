// SPDX-FileCopyrightText: 2026 nyxgoober <nyxgoober@duck.com>
// SPDX-License-Identifier: AGPL-3.0-or-later

import { z } from "zod";
import { type Call, type ToolServer, reason, gid, clean, makeT, query } from "../util";

export function register(server: ToolServer, call: Call) {
  const t = makeT(server);

  // ---- Guild settings ----
  t(
    "edit_guild",
    {
      guild_id: gid,
      name: z.string().min(2).max(100).optional(),
      description: z.string().nullable().optional(),
      verification_level: z.number().int().min(0).max(4).optional()
        .describe("0 none, 1 low, 2 medium, 3 high, 4 very high"),
      default_message_notifications: z.number().int().min(0).max(1).optional()
        .describe("0 all messages, 1 only mentions"),
      explicit_content_filter: z.number().int().min(0).max(2).optional()
        .describe("0 disabled, 1 members without roles, 2 all members"),
      afk_channel_id: z.string().nullable().optional(),
      afk_timeout: z.number().int().optional().describe("Seconds: 60, 300, 900, 1800, 3600"),
      system_channel_id: z.string().nullable().optional(),
      system_channel_flags: z.number().int().optional().describe("Bitfield of suppressed system messages"),
      rules_channel_id: z.string().nullable().optional(),
      public_updates_channel_id: z.string().nullable().optional(),
      preferred_locale: z.string().optional(),
      reason,
    },
    ({ guild_id, reason, ...rest }) =>
      call("PATCH", `/guilds/${guild_id}`, clean(rest), reason)
  );

  // ---- Welcome screen ----
  t("get_welcome_screen", { guild_id: gid }, ({ guild_id }) =>
    call("GET", `/guilds/${guild_id}/welcome-screen`)
  );

  t(
    "edit_welcome_screen",
    {
      guild_id: gid,
      enabled: z.boolean().optional(),
      description: z.string().nullable().optional(),
      welcome_channels: z
        .array(
          z.object({
            channel_id: z.string(),
            description: z.string(),
            emoji_id: z.string().nullable().optional(),
            emoji_name: z.string().nullable().optional(),
          })
        )
        .max(5)
        .optional()
        .describe("Replaces the full list"),
      reason,
    },
    ({ guild_id, reason, ...rest }) =>
      call("PATCH", `/guilds/${guild_id}/welcome-screen`, clean(rest), reason)
  );

  // ---- Onboarding ----
  t("get_onboarding", { guild_id: gid }, ({ guild_id }) =>
    call("GET", `/guilds/${guild_id}/onboarding`)
  );

  t(
    "edit_onboarding",
    {
      guild_id: gid,
      enabled: z.boolean().optional(),
      mode: z.number().int().min(0).max(1).optional().describe("0 default, 1 advanced"),
      default_channel_ids: z.array(z.string()).optional(),
      prompts: z.array(z.any()).optional()
        .describe("Full prompts array (replaces existing). Call get_onboarding first and edit that."),
      reason,
    },
    ({ guild_id, reason, ...rest }) =>
      call("PUT", `/guilds/${guild_id}/onboarding`, clean(rest), reason)
  );

  // ---- Widget ----
  t("get_widget_settings", { guild_id: gid }, ({ guild_id }) =>
    call("GET", `/guilds/${guild_id}/widget`)
  );

  t(
    "edit_widget_settings",
    {
      guild_id: gid,
      enabled: z.boolean().optional(),
      channel_id: z.string().nullable().optional(),
      reason,
    },
    ({ guild_id, reason, ...rest }) =>
      call("PATCH", `/guilds/${guild_id}/widget`, clean(rest), reason)
  );

  // ---- Prune ----
  t(
    "get_prune_count",
    {
      guild_id: gid,
      days: z.number().int().min(1).max(30).default(7),
      include_roles: z.array(z.string()).optional(),
    },
    ({ guild_id, days, include_roles }) =>
      call("GET", `/guilds/${guild_id}/prune?${query({ days, include_roles })}`)
  );

  t(
    "prune_members",
    {
      guild_id: gid,
      days: z.number().int().min(1).max(30),
      include_roles: z.array(z.string()).optional(),
      reason,
    },
    ({ guild_id, reason, days, include_roles }) =>
      call(
        "POST",
        `/guilds/${guild_id}/prune`,
        clean({ days, include_roles, compute_prune_count: true }),
        reason
      )
  );
}

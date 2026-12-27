// SPDX-FileCopyrightText: 2026 nyxgoober <nyxgoober@duck.com>
// SPDX-License-Identifier: AGPL-3.0-or-later

import { z } from "zod";
import { type Call, type ToolServer, reason, gid, clean, makeT } from "../util";

const ruleId = z.string().describe("AutoMod rule ID");

const triggerMetadata = z
  .object({
    keyword_filter: z.array(z.string()).max(1000).optional(),
    regex_patterns: z.array(z.string()).max(10).optional(),
    allow_list: z.array(z.string()).optional(),
    presets: z.array(z.number().int()).optional().describe("1 profanity, 2 sexual content, 3 slurs"),
    mention_total_limit: z.number().int().min(1).max(50).optional(),
    mention_raid_protection_enabled: z.boolean().optional(),
  })
  .optional()
  .describe("Depends on trigger_type: 1 keyword, 4 keyword_preset, 5 mention_spam");

const actions = z
  .array(
    z.object({
      type: z.number().int().describe("1 block message, 2 send alert, 3 timeout, 4 block member interactions"),
      channel_id: z.string().optional().describe("For type 2"),
      duration_seconds: z.number().int().max(2419200).optional().describe("For type 3"),
      custom_message: z.string().max(150).optional().describe("For type 1"),
    })
  )
  .describe("Replaces all actions on edit");

/** Discord expects action metadata in a nested `metadata` object. */
const toActions = (list: any[] | undefined) =>
  list?.map((a) => ({
    type: a.type,
    metadata: clean({
      channel_id: a.channel_id,
      duration_seconds: a.duration_seconds,
      custom_message: a.custom_message,
    }),
  }));

export function register(server: ToolServer, call: Call) {
  const t = makeT(server);

  t("list_automod_rules", { guild_id: gid }, ({ guild_id }) =>
    call("GET", `/guilds/${guild_id}/auto-moderation/rules`)
  );
  t("get_automod_rule", { guild_id: gid, rule_id: ruleId }, ({ guild_id, rule_id }) =>
    call("GET", `/guilds/${guild_id}/auto-moderation/rules/${rule_id}`)
  );

  t(
    "create_automod_rule",
    {
      guild_id: gid,
      name: z.string().min(1).max(100),
      trigger_type: z.number().int().describe("1 keyword, 3 spam, 4 keyword_preset, 5 mention_spam, 6 member_profile"),
      trigger_metadata: triggerMetadata,
      actions,
      enabled: z.boolean().default(true),
      exempt_roles: z.array(z.string()).max(20).optional(),
      exempt_channels: z.array(z.string()).max(50).optional(),
      reason,
    },
    ({ guild_id, reason, ...rest }) =>
      call(
        "POST",
        `/guilds/${guild_id}/auto-moderation/rules`,
        clean({ ...rest, event_type: 1, actions: toActions(rest.actions) }),
        reason
      )
  );

  t(
    "edit_automod_rule",
    {
      guild_id: gid,
      rule_id: ruleId,
      name: z.string().min(1).max(100).optional(),
      trigger_metadata: triggerMetadata,
      actions: actions.optional(),
      enabled: z.boolean().optional(),
      exempt_roles: z.array(z.string()).max(20).optional().describe("Replaces the list"),
      exempt_channels: z.array(z.string()).max(50).optional().describe("Replaces the list"),
      reason,
    },
    ({ guild_id, rule_id, reason, actions: acts, ...rest }) =>
      call(
        "PATCH",
        `/guilds/${guild_id}/auto-moderation/rules/${rule_id}`,
        clean({ ...rest, actions: toActions(acts) }),
        reason
      )
  );

  t("delete_automod_rule", { guild_id: gid, rule_id: ruleId, reason }, ({ guild_id, rule_id, reason }) =>
    call("DELETE", `/guilds/${guild_id}/auto-moderation/rules/${rule_id}`, undefined, reason)
  );
}

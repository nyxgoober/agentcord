// SPDX-FileCopyrightText: 2026 nyxgoober <nyxgoober@duck.com>
// SPDX-License-Identifier: AGPL-3.0-or-later

import { z } from "zod";
import {
  type Call,
  type ToolServer,
  reason,
  gid,
  cid,
  clean,
  makeT,
  query,
  dataUri,
  fetchBytes,
} from "../util";

export function register(server: ToolServer, call: Call) {
  const t = makeT(server);

  // ---------- Webhooks ----------
  t("list_channel_webhooks", { channel_id: cid }, ({ channel_id }) =>
    call("GET", `/channels/${channel_id}/webhooks`)
  );
  t("list_guild_webhooks", { guild_id: gid }, ({ guild_id }) =>
    call("GET", `/guilds/${guild_id}/webhooks`)
  );
  t(
    "create_webhook",
    { channel_id: cid, name: z.string().min(1).max(80), avatar_url: z.string().optional(), reason },
    async ({ channel_id, name, avatar_url, reason }) =>
      call(
        "POST",
        `/channels/${channel_id}/webhooks`,
        clean({ name, avatar: avatar_url ? await dataUri(avatar_url, 256 * 1024) : undefined }),
        reason
      )
  );
  t(
    "edit_webhook",
    {
      webhook_id: z.string(),
      name: z.string().max(80).optional(),
      channel_id: z.string().optional().describe("Move to another channel"),
      avatar_url: z.string().optional(),
      reason,
    },
    async ({ webhook_id, avatar_url, reason, ...rest }) =>
      call(
        "PATCH",
        `/webhooks/${webhook_id}`,
        clean({ ...rest, avatar: avatar_url ? await dataUri(avatar_url, 256 * 1024) : undefined }),
        reason
      )
  );
  t("delete_webhook", { webhook_id: z.string(), reason }, ({ webhook_id, reason }) =>
    call("DELETE", `/webhooks/${webhook_id}`, undefined, reason)
  );
  t(
    "execute_webhook",
    {
      webhook_id: z.string(),
      webhook_token: z.string().optional().describe("Looked up automatically if omitted"),
      content: z.string().max(2000).optional(),
      username: z.string().optional(),
      avatar_url: z.string().optional(),
      embeds: z.array(z.any()).max(10).optional(),
      components: z.array(z.any()).max(40).optional()
        .describe("Message components. With components_v2, at most 40 total components."),
      components_v2: z.boolean().default(false)
        .describe("Set the IS_COMPONENTS_V2 flag (32768). Message can then only contain components."),
      flags: z.number().int().optional()
        .describe("Extra flags: SUPPRESS_EMBEDS=4, SUPPRESS_NOTIFICATIONS=4096."),
      thread_id: z.string().optional(),
    },
    async ({ webhook_id, webhook_token, thread_id, content, embeds, components, components_v2, flags, ...rest }) => {
      if (components_v2 && (content || embeds?.length)) {
        return {
          error: 400,
          detail: "Components v2 messages can only contain components — omit content and embeds.",
        };
      }

      let token = webhook_token;
      if (!token) {
        const hook = await call("GET", `/webhooks/${webhook_id}`);
        if (hook.error !== undefined) return hook;
        if (!hook.token) return { error: 400, detail: "This webhook has no token and cannot be executed." };
        token = hook.token;
      }

      const messageFlags = (flags ?? 0) | (components_v2 ? 1 << 15 : 0);
      return call(
        "POST",
        `/webhooks/${webhook_id}/${token}?${query({
          wait: true,
          thread_id,
          // Non-application-owned webhooks ignore `components` unless this is set.
          with_components: components ? true : undefined,
        })}`,
        clean({ ...rest, content, embeds, components, flags: messageFlags || undefined })
      );
    }
  );

  // ---------- Invites ----------
  t("list_invites", { guild_id: gid }, ({ guild_id }) => call("GET", `/guilds/${guild_id}/invites`));
  t("get_invite", { code: z.string() }, ({ code }) =>
    call("GET", `/invites/${code}?with_counts=true&with_expiration=true`)
  );
  t(
    "create_invite",
    {
      channel_id: cid,
      max_age: z.number().int().min(0).max(604800).default(86400).describe("Seconds, 0 = never expires"),
      max_uses: z.number().int().min(0).max(100).default(0).describe("0 = unlimited"),
      temporary: z.boolean().default(false),
      unique: z.boolean().default(true),
      reason,
    },
    ({ channel_id, reason, ...rest }) => call("POST", `/channels/${channel_id}/invites`, rest, reason)
  );
  t("delete_invite", { code: z.string(), reason }, ({ code, reason }) =>
    call("DELETE", `/invites/${code}`, undefined, reason)
  );

  // ---------- Emojis ----------
  t("list_emojis", { guild_id: gid }, ({ guild_id }) => call("GET", `/guilds/${guild_id}/emojis`));
  t("get_emoji", { guild_id: gid, emoji_id: z.string() }, ({ guild_id, emoji_id }) =>
    call("GET", `/guilds/${guild_id}/emojis/${emoji_id}`)
  );
  t(
    "create_emoji",
    {
      guild_id: gid,
      name: z.string().min(2).max(32),
      image_url: z.string().describe("https URL of PNG/JPG/GIF, max 256 KB"),
      roles: z.array(z.string()).optional().describe("Restrict to these role IDs"),
      reason,
    },
    async ({ guild_id, name, image_url, roles, reason }) =>
      call(
        "POST",
        `/guilds/${guild_id}/emojis`,
        clean({ name, image: await dataUri(image_url, 256 * 1024), roles }),
        reason
      )
  );
  t(
    "edit_emoji",
    {
      guild_id: gid,
      emoji_id: z.string(),
      name: z.string().min(2).max(32).optional(),
      roles: z.array(z.string()).nullable().optional(),
      reason,
    },
    ({ guild_id, emoji_id, reason, ...rest }) =>
      call("PATCH", `/guilds/${guild_id}/emojis/${emoji_id}`, clean(rest), reason)
  );
  t("delete_emoji", { guild_id: gid, emoji_id: z.string(), reason }, ({ guild_id, emoji_id, reason }) =>
    call("DELETE", `/guilds/${guild_id}/emojis/${emoji_id}`, undefined, reason)
  );

  // ---------- Stickers ----------
  t("list_stickers", { guild_id: gid }, ({ guild_id }) => call("GET", `/guilds/${guild_id}/stickers`));
  t("get_sticker", { guild_id: gid, sticker_id: z.string() }, ({ guild_id, sticker_id }) =>
    call("GET", `/guilds/${guild_id}/stickers/${sticker_id}`)
  );
  t(
    "create_sticker",
    {
      guild_id: gid,
      name: z.string().min(2).max(30),
      description: z.string().min(2).max(100),
      tags: z.string().max(200).describe("Autocomplete tag, usually a related emoji name"),
      image_url: z.string().describe("https URL of PNG/APNG/Lottie JSON, max 512 KB"),
      reason,
    },
    async ({ guild_id, name, description, tags, image_url, reason }) => {
      const { buf, type } = await fetchBytes(image_url, 512 * 1024);
      const ext = type.includes("json") ? "json" : type.split("/")[1] || "png";
      const fd = new FormData();
      fd.set("name", name);
      fd.set("description", description);
      fd.set("tags", tags);
      fd.set("file", new Blob([buf], { type }), `sticker.${ext}`);
      return call("POST", `/guilds/${guild_id}/stickers`, fd, reason);
    }
  );
  t(
    "edit_sticker",
    {
      guild_id: gid,
      sticker_id: z.string(),
      name: z.string().min(2).max(30).optional(),
      description: z.string().min(2).max(100).nullable().optional(),
      tags: z.string().max(200).optional(),
      reason,
    },
    ({ guild_id, sticker_id, reason, ...rest }) =>
      call("PATCH", `/guilds/${guild_id}/stickers/${sticker_id}`, clean(rest), reason)
  );
  t("delete_sticker", { guild_id: gid, sticker_id: z.string(), reason }, ({ guild_id, sticker_id, reason }) =>
    call("DELETE", `/guilds/${guild_id}/stickers/${sticker_id}`, undefined, reason)
  );

  // ---------- Scheduled events ----------
  const ENTITY = { stage: 1, voice: 2, external: 3 } as const;
  t("list_scheduled_events", { guild_id: gid }, ({ guild_id }) =>
    call("GET", `/guilds/${guild_id}/scheduled-events?with_user_count=true`)
  );
  t(
    "get_scheduled_event",
    { guild_id: gid, event_id: z.string(), with_user_count: z.boolean().default(true) },
    ({ guild_id, event_id, with_user_count }) =>
      call("GET", `/guilds/${guild_id}/scheduled-events/${event_id}?${query({ with_user_count })}`)
  );
  t(
    "create_scheduled_event",
    {
      guild_id: gid,
      name: z.string().min(1).max(100),
      type: z.enum(["stage", "voice", "external"]),
      start_time: z.string().describe("ISO 8601, e.g. 2026-12-25T18:00:00+07:00"),
      end_time: z.string().optional().describe("Required for external events"),
      channel_id: z.string().optional().describe("Required for stage and voice"),
      location: z.string().max(100).optional().describe("Required for external"),
      description: z.string().max(1000).optional(),
      reason,
    },
    ({ guild_id, name, type, start_time, end_time, channel_id, location, description, reason }) =>
      call(
        "POST",
        `/guilds/${guild_id}/scheduled-events`,
        clean({
          name,
          privacy_level: 2,
          entity_type: ENTITY[type as keyof typeof ENTITY],
          scheduled_start_time: new Date(start_time).toISOString(),
          scheduled_end_time: end_time ? new Date(end_time).toISOString() : undefined,
          channel_id,
          entity_metadata: location ? { location } : undefined,
          description,
        }),
        reason
      )
  );
  t(
    "edit_scheduled_event",
    {
      guild_id: gid,
      event_id: z.string(),
      name: z.string().max(100).optional(),
      start_time: z.string().optional(),
      end_time: z.string().optional(),
      channel_id: z.string().nullable().optional(),
      location: z.string().max(100).optional(),
      description: z.string().max(1000).optional(),
      status: z.number().int().min(1).max(4).optional().describe("1 scheduled, 2 active, 3 completed, 4 canceled"),
      reason,
    },
    ({ guild_id, event_id, start_time, end_time, location, reason, ...rest }) =>
      call(
        "PATCH",
        `/guilds/${guild_id}/scheduled-events/${event_id}`,
        clean({
          ...rest,
          scheduled_start_time: start_time ? new Date(start_time).toISOString() : undefined,
          scheduled_end_time: end_time ? new Date(end_time).toISOString() : undefined,
          entity_metadata: location ? { location } : undefined,
        }),
        reason
      )
  );
  t(
    "delete_scheduled_event",
    { guild_id: gid, event_id: z.string(), reason },
    ({ guild_id, event_id, reason }) =>
      call("DELETE", `/guilds/${guild_id}/scheduled-events/${event_id}`, undefined, reason)
  );

  // ---------- Stage instances ----------
  t("get_stage_instance", { channel_id: cid }, ({ channel_id }) => call("GET", `/stage-instances/${channel_id}`));
  t(
    "create_stage_instance",
    {
      channel_id: cid,
      topic: z.string().min(1).max(120),
      privacy_level: z.number().int().default(2).describe("2 = guild only"),
      reason,
    },
    ({ reason, ...rest }) => call("POST", `/stage-instances`, rest, reason)
  );
  t(
    "edit_stage_instance",
    { channel_id: cid, topic: z.string().min(1).max(120), reason },
    ({ channel_id, topic, reason }) => call("PATCH", `/stage-instances/${channel_id}`, { topic }, reason)
  );
  t("delete_stage_instance", { channel_id: cid, reason }, ({ channel_id, reason }) =>
    call("DELETE", `/stage-instances/${channel_id}`, undefined, reason)
  );

  // ---------- Soundboard ----------
  t("list_soundboard_sounds", { guild_id: gid }, ({ guild_id }) =>
    call("GET", `/guilds/${guild_id}/soundboard-sounds`)
  );
  t(
    "create_soundboard_sound",
    {
      guild_id: gid,
      name: z.string().min(2).max(32),
      sound_url: z.string().describe("https URL of MP3 or OGG, max 512 KB, up to 5.2 s"),
      volume: z.number().min(0).max(1).default(1),
      emoji_name: z.string().optional(),
      reason,
    },
    async ({ guild_id, name, sound_url, volume, emoji_name, reason }) =>
      call(
        "POST",
        `/guilds/${guild_id}/soundboard-sounds`,
        clean({ name, sound: await dataUri(sound_url, 512 * 1024), volume, emoji_name }),
        reason
      )
  );
  t(
    "edit_soundboard_sound",
    {
      guild_id: gid,
      sound_id: z.string(),
      name: z.string().min(2).max(32).optional(),
      volume: z.number().min(0).max(1).optional(),
      emoji_name: z.string().nullable().optional(),
      reason,
    },
    ({ guild_id, sound_id, reason, ...rest }) =>
      call("PATCH", `/guilds/${guild_id}/soundboard-sounds/${sound_id}`, clean(rest), reason)
  );
  t(
    "delete_soundboard_sound",
    { guild_id: gid, sound_id: z.string(), reason },
    ({ guild_id, sound_id, reason }) =>
      call("DELETE", `/guilds/${guild_id}/soundboard-sounds/${sound_id}`, undefined, reason)
  );
}

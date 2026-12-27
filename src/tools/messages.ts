// SPDX-FileCopyrightText: 2026 nyxgoober <nyxgoober@duck.com>
// SPDX-License-Identifier: AGPL-3.0-or-later

import { z } from "zod";
import { message } from "../format";
import {
  type Call,
  type ToolServer,
  reason,
  gid,
  cid,
  mid,
  clean,
  makeT,
  query,
} from "../util";

const emoji = z.string().describe('Unicode emoji like "👍", or custom as "name:id"');
const enc = encodeURIComponent;
/** Auto-archive minutes accepted by Discord. */
const archive = z.number().int().optional().describe("Auto-archive minutes: 60, 1440, 4320, 10080");

export function register(server: ToolServer, call: Call) {
  const t = makeT(server);

  // ---------- Messages ----------
  t(
    "send_message",
    {
      channel_id: cid,
      content: z.string().max(2000),
      reply_to: mid.optional().describe("Message ID to reply to"),
    },
    ({ channel_id, content, reply_to }) =>
      call("POST", `/channels/${channel_id}/messages`, {
        content,
        ...(reply_to ? { message_reference: { message_id: reply_to } } : {}),
      })
  );
  t("get_message", { channel_id: cid, message_id: mid }, async ({ channel_id, message_id }) => {
    const r = await call("GET", `/channels/${channel_id}/messages/${message_id}`);
    return r.error !== undefined ? r : message(r);
  });
  t(
    "edit_message",
    {
      channel_id: cid,
      message_id: mid,
      content: z.string().max(2000).optional(),
      embeds: z.array(z.any()).max(10).optional(),
    },
    ({ channel_id, message_id, ...rest }) =>
      call("PATCH", `/channels/${channel_id}/messages/${message_id}`, clean(rest))
  );
  t("delete_message", { channel_id: cid, message_id: mid, reason }, ({ channel_id, message_id, reason }) =>
    call("DELETE", `/channels/${channel_id}/messages/${message_id}`, undefined, reason)
  );
  t(
    "bulk_delete_messages",
    {
      channel_id: cid,
      message_ids: z.array(z.string()).min(2).max(100).describe("Must be under 14 days old"),
      reason,
    },
    ({ channel_id, message_ids, reason }) =>
      call("POST", `/channels/${channel_id}/messages/bulk-delete`, { messages: message_ids }, reason)
  );
  t("crosspost_message", { channel_id: cid, message_id: mid }, ({ channel_id, message_id }) =>
    call("POST", `/channels/${channel_id}/messages/${message_id}/crosspost`)
  );

  // ---------- Pins ----------
  t("list_pins", { channel_id: cid }, async ({ channel_id }) => {
    const r = await call("GET", `/channels/${channel_id}/pins`);
    return Array.isArray(r) ? r.map(message) : r;
  });
  t("pin_message", { channel_id: cid, message_id: mid, reason }, ({ channel_id, message_id, reason }) =>
    call("PUT", `/channels/${channel_id}/pins/${message_id}`, undefined, reason)
  );
  t("unpin_message", { channel_id: cid, message_id: mid, reason }, ({ channel_id, message_id, reason }) =>
    call("DELETE", `/channels/${channel_id}/pins/${message_id}`, undefined, reason)
  );

  // ---------- Reactions ----------
  t(
    "add_reaction",
    { channel_id: cid, message_id: mid, emoji },
    ({ channel_id, message_id, emoji }) =>
      call("PUT", `/channels/${channel_id}/messages/${message_id}/reactions/${enc(emoji)}/@me`)
  );
  t(
    "remove_reaction",
    {
      channel_id: cid,
      message_id: mid,
      emoji,
      user_id: z.string().optional().describe("Omit to remove the bot's own reaction"),
    },
    ({ channel_id, message_id, emoji, user_id }) =>
      call("DELETE", `/channels/${channel_id}/messages/${message_id}/reactions/${enc(emoji)}/${user_id ?? "@me"}`)
  );
  t(
    "clear_reactions",
    { channel_id: cid, message_id: mid, emoji: emoji.optional().describe("Omit to clear all reactions") },
    ({ channel_id, message_id, emoji }) =>
      call(
        "DELETE",
        `/channels/${channel_id}/messages/${message_id}/reactions${emoji ? "/" + enc(emoji) : ""}`
      )
  );

  // ---------- Threads ----------
  t(
    "create_thread_from_message",
    { channel_id: cid, message_id: mid, name: z.string().min(1).max(100), auto_archive_duration: archive, reason },
    ({ channel_id, message_id, reason, ...rest }) =>
      call("POST", `/channels/${channel_id}/messages/${message_id}/threads`, clean(rest), reason)
  );
  t(
    "create_thread",
    {
      channel_id: cid,
      name: z.string().min(1).max(100),
      private: z.boolean().default(false),
      auto_archive_duration: archive,
      reason,
    },
    ({ channel_id, name, private: priv, auto_archive_duration, reason }) =>
      call(
        "POST",
        `/channels/${channel_id}/threads`,
        clean({ name, type: priv ? 12 : 11, auto_archive_duration, invitable: priv ? true : undefined }),
        reason
      )
  );
  t(
    "create_forum_post",
    {
      channel_id: z.string().describe("Forum channel ID"),
      name: z.string().min(1).max(100),
      content: z.string().max(2000),
      applied_tags: z.array(z.string()).optional(),
      auto_archive_duration: archive,
      reason,
    },
    ({ channel_id, name, content, applied_tags, auto_archive_duration, reason }) =>
      call(
        "POST",
        `/channels/${channel_id}/threads`,
        clean({ name, message: { content }, applied_tags, auto_archive_duration }),
        reason
      )
  );
  t(
    "edit_thread",
    {
      thread_id: z.string(),
      name: z.string().max(100).optional(),
      archived: z.boolean().optional(),
      locked: z.boolean().optional(),
      auto_archive_duration: archive,
      applied_tags: z.array(z.string()).optional(),
      reason,
    },
    ({ thread_id, reason, ...rest }) => call("PATCH", `/channels/${thread_id}`, clean(rest), reason)
  );
  t("list_active_threads", { guild_id: gid }, ({ guild_id }) =>
    call("GET", `/guilds/${guild_id}/threads/active`)
  );
  t(
    "list_archived_threads",
    {
      channel_id: cid,
      visibility: z.enum(["public", "private"]).default("public"),
      limit: z.number().int().min(1).max(100).default(25),
      before: z.string().optional().describe("ISO 8601 timestamp"),
    },
    ({ channel_id, visibility, limit, before }) =>
      call("GET", `/channels/${channel_id}/threads/archived/${visibility}?${query({ limit, before })}`)
  );
  t(
    "add_thread_member",
    { thread_id: z.string(), user_id: z.string() },
    ({ thread_id, user_id }) => call("PUT", `/channels/${thread_id}/thread-members/${user_id}`)
  );
  t(
    "remove_thread_member",
    { thread_id: z.string(), user_id: z.string() },
    ({ thread_id, user_id }) => call("DELETE", `/channels/${thread_id}/thread-members/${user_id}`)
  );
}

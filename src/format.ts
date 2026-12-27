// SPDX-FileCopyrightText: 2026 nyxgoober <nyxgoober@duck.com>
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * Turns Discord's verbose JSON into compact, readable tool output.
 * Applied to every tool result by the registration wrapper in util.ts.
 */
import { names } from "./perms";

/** Cosmetic fields that are never useful to the model. */
const NOISE = new Set([
  "avatar", "banner", "banner_color", "accent_color", "discriminator", "public_flags",
  "avatar_decoration_data", "collectibles", "clan", "primary_guild", "display_name_styles",
  "icon_hash", "splash", "discovery_splash", "home_header",
]);

const CHANNEL_TYPES: Record<number, string> = {
  0: "text", 2: "voice", 4: "category", 5: "announcement", 10: "announcement_thread",
  11: "public_thread", 12: "private_thread", 13: "stage", 15: "forum", 16: "media",
};
export const channelType = (t: number) => CHANNEL_TYPES[t] ?? String(t);

const isBits = (v: unknown) => typeof v === "string" && /^\d+$/.test(v);

/**
 * Recursively drop nulls, noise and webhook secrets, shrink user objects and
 * decode permission bitfields. Empty arrays are kept so that results can be
 * edited and sent back (onboarding, AutoMod, welcome screen).
 */
export function tidy(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(tidy);
  if (!value || typeof value !== "object") return value;

  const o = value as Record<string, any>;
  if (typeof o.username === "string" && typeof o.id === "string") {
    return {
      id: o.id,
      username: o.username,
      ...(o.global_name ? { display_name: o.global_name } : {}),
      ...(o.bot ? { bot: true } : {}),
    };
  }

  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) {
    if (v === null || v === undefined || NOISE.has(k)) continue;
    // Webhook tokens (and the URLs embedding them) must not reach the model.
    if (k === "token" || (k === "url" && "token" in o)) continue;
    out[k] = ["permissions", "allow", "deny"].includes(k) && isBits(v) ? names(v as string) : tidy(v);
  }
  return out;
}

const HINTS: Record<number, string> = {
  10003: "Unknown channel. Check the ID with list_channels.",
  10004: "Unknown guild. Check the ID and that the bot is in the server.",
  10007: "Unknown member. That user may not be in the server.",
  10008: "Unknown message. Check the channel and message IDs.",
  10011: "Unknown role. Check the ID with list_roles.",
  50001: "Missing access. The bot cannot see this resource.",
  50013: "Missing permissions. Check the bot's role permissions and that its role is above the target.",
  50035: "Invalid request body. See the field errors in detail.",
};

/** Explain a failed call ({ error, detail }) in plain words. */
export function describeError(e: { error: number; detail: any; retry_after_ms?: number }) {
  const code: number | undefined = e.detail?.code;
  return {
    error: e.error,
    message: e.detail?.message ?? String(e.detail),
    ...(code ? { discord_code: code } : {}),
    ...(code && HINTS[code] ? { hint: HINTS[code] } : {}),
    ...(e.detail?.errors ? { detail: e.detail.errors } : {}),
    ...(e.retry_after_ms !== undefined ? { retry_after_ms: e.retry_after_ms } : {}),
  };
}

/** Lists get a count, so "nothing found" is unambiguous. */
export function format(out: unknown): unknown {
  const clean = tidy(out ?? null);
  return Array.isArray(clean) ? { count: clean.length, items: clean } : clean;
}

/** Compact view of a message, shared by read_messages, get_message and list_pins. */
export function message(m: any) {
  const some = (a: any[] | undefined) => (a?.length ? a : undefined);
  return {
    id: m.id,
    author: m.author?.username,
    author_id: m.author?.id,
    timestamp: m.timestamp,
    edited_at: m.edited_timestamp ?? undefined,
    content: m.content,
    reply_to: m.message_reference?.message_id,
    embeds: some(m.embeds),
    components: some(m.components),
    // IS_COMPONENTS_V2 (1 << 15): text lives in components, not content.
    components_v2: (m.flags ?? 0) & (1 << 15) ? true : undefined,
    attachments: some(m.attachments?.map((a: any) => a.url)),
    reactions: some(m.reactions?.map((r: any) => ({ emoji: r.emoji?.name, count: r.count }))),
    pinned: m.pinned || undefined,
  };
}

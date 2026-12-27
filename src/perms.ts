// SPDX-FileCopyrightText: 2026 nyxgoober <nyxgoober@duck.com>
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * Discord permission flags (bit positions), per the current API docs.
 * Values are kept as bits, not bitmasks — `bits()` builds the mask.
 */
export const PERMS: Record<string, number> = {
  CREATE_INSTANT_INVITE: 0,
  KICK_MEMBERS: 1,
  BAN_MEMBERS: 2,
  ADMINISTRATOR: 3,
  MANAGE_CHANNELS: 4,
  MANAGE_GUILD: 5,
  ADD_REACTIONS: 6,
  VIEW_AUDIT_LOG: 7,
  PRIORITY_SPEAKER: 8,
  STREAM: 9,
  VIEW_CHANNEL: 10,
  SEND_MESSAGES: 11,
  SEND_TTS_MESSAGES: 12,
  MANAGE_MESSAGES: 13,
  EMBED_LINKS: 14,
  ATTACH_FILES: 15,
  READ_MESSAGE_HISTORY: 16,
  MENTION_EVERYONE: 17,
  USE_EXTERNAL_EMOJIS: 18,
  VIEW_GUILD_INSIGHTS: 19,
  CONNECT: 20,
  SPEAK: 21,
  MUTE_MEMBERS: 22,
  DEAFEN_MEMBERS: 23,
  MOVE_MEMBERS: 24,
  USE_VAD: 25,
  CHANGE_NICKNAME: 26,
  MANAGE_NICKNAMES: 27,
  MANAGE_ROLES: 28,
  MANAGE_WEBHOOKS: 29,
  MANAGE_GUILD_EXPRESSIONS: 30,
  USE_APPLICATION_COMMANDS: 31,
  REQUEST_TO_SPEAK: 32,
  MANAGE_EVENTS: 33,
  MANAGE_THREADS: 34,
  CREATE_PUBLIC_THREADS: 35,
  CREATE_PRIVATE_THREADS: 36,
  USE_EXTERNAL_STICKERS: 37,
  SEND_MESSAGES_IN_THREADS: 38,
  USE_EMBEDDED_ACTIVITIES: 39,
  MODERATE_MEMBERS: 40,
  VIEW_CREATOR_MONETIZATION_ANALYTICS: 41,
  USE_SOUNDBOARD: 42,
  CREATE_GUILD_EXPRESSIONS: 43,
  CREATE_EVENTS: 44,
  USE_EXTERNAL_SOUNDS: 45,
  SEND_VOICE_MESSAGES: 46,
  // bit 47 is unused by Discord
  SET_VOICE_CHANNEL_STATUS: 48,
  SEND_POLLS: 49,
  USE_EXTERNAL_APPS: 50,
  PIN_MESSAGES: 51,
  BYPASS_SLOWMODE: 52,
};

/** ["SEND_MESSAGES"] -> "2048" (string, since bitfields exceed 2^53 in general) */
export function bits(list: string[] = []): string {
  let v = 0n;
  for (const n of list) {
    const bit = PERMS[n.toUpperCase()];
    if (bit === undefined) throw new Error(`Unknown permission: ${n}`);
    v |= 1n << BigInt(bit);
  }
  return v.toString();
}

/** "2048" -> ["SEND_MESSAGES"] */
export function names(value: string | bigint | number): string[] {
  const v = BigInt(value);
  return Object.entries(PERMS)
    .filter(([, bit]) => (v >> BigInt(bit)) & 1n)
    .map(([n]) => n);
}

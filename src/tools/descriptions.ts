// SPDX-FileCopyrightText: 2026 nyxgoober <nyxgoober@duck.com>
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * Tool-level descriptions shown to the model in tools/list.
 * Field-level docs live on the zod schemas in each tool module.
 */
export const TOOL_DESCRIPTIONS: Record<string, string> = {
  // guild settings
  edit_guild: "Edit a guild's name, description, verification level, channels and locale.",
  get_welcome_screen: "Read a guild's welcome screen.",
  edit_welcome_screen: "Replace a guild's welcome screen and its welcome channels.",
  get_onboarding: "Read a guild's onboarding flow and prompts.",
  edit_onboarding: "Replace a guild's onboarding settings, channels and prompts.",
  get_widget_settings: "Read a guild's server widget settings.",
  edit_widget_settings: "Enable or disable a guild's widget and set its channel.",
  get_prune_count: "Preview how many members would be removed by an inactivity prune.",
  prune_members: "Prune inactive members from a guild.",

  // channels
  list_channels: "List a guild's channels sorted by position.",
  get_channel: "Get a channel, with permission overwrites decoded into readable names.",
  create_channel: "Create a text, voice, category, announcement, stage or forum channel.",
  edit_channel: "Edit a channel's settings.",
  delete_channel: "Delete a channel.",
  reorder_channels: "Move channels and/or change their parent category.",
  set_channel_overwrite: "Set a role or member's permission overwrite on a channel.",
  delete_channel_overwrite: "Remove a role or member's permission overwrite from a channel.",

  // roles
  list_roles: "List a guild's roles with permissions decoded into readable names.",
  create_role: "Create a role with a name, color and permissions.",
  edit_role: "Edit a role. Permissions replace the full set — call list_roles first.",
  move_role: "Change a role's position in the hierarchy.",
  delete_role: "Delete a role.",
  set_member_role: "Add or remove a role from a member.",

  // moderation
  timeout_member: "Timeout a member for up to 28 days, or clear their timeout with minutes=0.",
  kick_member: "Kick a member from a guild.",
  ban_member: "Ban a member and optionally delete their recent messages.",
  unban_member: "Unban a user from a guild.",
  edit_member: "Edit a member's nickname and roles.",

  // reads
  get_guild: "Get a guild with approximate member and presence counts.",
  get_member: "Get a guild member.",
  list_members: "List guild members with pagination. Requires the Server Members intent.",
  read_messages: "Read recent messages with embeds and Components v2 components as JSON. raw=true returns full Discord message objects. Requires Message Content intent for text.",
  get_audit_log: "Read a guild's audit log with optional filters.",

  // messages
  send_message: "Send a message to a channel, optionally as a reply.",
  get_message: "Get a single message from a channel.",
  edit_message: "Edit a message's content and embeds.",
  delete_message: "Delete a message.",
  bulk_delete_messages: "Delete 2-100 messages at once. Messages must be under 14 days old.",
  crosspost_message: "Crosspost a message from an announcement channel.",
  list_pins: "List pinned messages in a channel.",
  pin_message: "Pin a message in a channel.",
  unpin_message: "Unpin a message from a channel.",
  add_reaction: "Add a reaction to a message.",
  remove_reaction: "Remove a reaction from a message, or the bot's own by default.",
  clear_reactions: "Clear all reactions from a message, or just one emoji.",
  create_thread_from_message: "Create a thread attached to an existing message.",
  create_thread: "Create a public or private thread in a channel.",
  create_forum_post: "Create a post in a forum channel.",
  edit_thread: "Edit a thread's name, archive state, lock state, tags or auto-archive duration.",
  list_active_threads: "List all active threads in a guild.",
  list_archived_threads: "List archived public or private threads in a channel.",
  add_thread_member: "Add a member to a thread.",
  remove_thread_member: "Remove a member from a thread.",

  // automod
  list_automod_rules: "List a guild's auto-moderation rules.",
  get_automod_rule: "Get one auto-moderation rule.",
  create_automod_rule: "Create an auto-moderation rule with triggers and actions.",
  edit_automod_rule: "Edit an auto-moderation rule. Actions and exemption lists are replaced.",
  delete_automod_rule: "Delete an auto-moderation rule.",

  // webhooks
  list_channel_webhooks: "List webhooks in a channel.",
  list_guild_webhooks: "List webhooks in a guild.",
  create_webhook: "Create a webhook in a channel, optionally with an avatar URL.",
  edit_webhook: "Edit a webhook's name, channel or avatar.",
  delete_webhook: "Delete a webhook.",
  execute_webhook: "Send a message through a webhook and wait for the result. Supports Components v2 via components_v2 + components.",

  // invites
  list_invites: "List a guild's invites.",
  get_invite: "Get an invite by its code, including its target channel and guild.",
  create_invite: "Create an invite to a channel.",
  delete_invite: "Delete an invite by its code.",

  // emojis
  list_emojis: "List a guild's custom emojis.",
  get_emoji: "Get one custom emoji from a guild.",
  create_emoji: "Create a guild emoji from an https image URL.",
  edit_emoji: "Edit an emoji's name or role restrictions.",
  delete_emoji: "Delete a guild emoji.",

  // stickers
  list_stickers: "List a guild's custom stickers.",
  get_sticker: "Get one custom sticker from a guild.",
  create_sticker: "Create a guild sticker from an https PNG, APNG or Lottie JSON URL.",
  edit_sticker: "Edit a sticker's name, description or tags.",
  delete_sticker: "Delete a guild sticker.",

  // scheduled events
  list_scheduled_events: "List a guild's scheduled events with user counts.",
  get_scheduled_event: "Get one scheduled event from a guild.",
  create_scheduled_event: "Create a stage, voice or external scheduled event.",
  edit_scheduled_event: "Edit a scheduled event's details, time, channel or status.",
  delete_scheduled_event: "Delete a scheduled event.",

  // stage instances
  get_stage_instance: "Get the stage instance for a stage channel.",
  create_stage_instance: "Start a stage instance in a stage channel.",
  edit_stage_instance: "Edit a stage instance's topic.",
  delete_stage_instance: "End a stage instance.",

  // soundboard
  list_soundboard_sounds: "List a guild's soundboard sounds.",
  create_soundboard_sound: "Create a soundboard sound from an https MP3 or OGG URL.",
  edit_soundboard_sound: "Edit a soundboard sound's name, volume or emoji.",
  delete_soundboard_sound: "Delete a soundboard sound.",
};

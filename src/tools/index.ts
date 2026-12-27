// SPDX-FileCopyrightText: 2026 nyxgoober <nyxgoober@duck.com>
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Call, ToolServer } from "../util";
import { register as settings } from "./settings";
import { register as channels } from "./channels";
import { register as roles } from "./roles";
import { register as moderation } from "./moderation";
import { register as reads } from "./reads";
import { register as messages } from "./messages";
import { register as automod } from "./automod";
import { register as extras } from "./extras";

/** Register every tool module on the server. Add new modules here only. */
export function registerAll(server: ToolServer, call: Call) {
  const modules = { settings, channels, roles, moderation, reads, messages, automod, extras };
  for (const register of Object.values(modules)) register(server, call);
}

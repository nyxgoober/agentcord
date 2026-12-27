// SPDX-FileCopyrightText: 2026 nyxgoober <nyxgoober@duck.com>
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Call } from "./util";

const API = "https://discord.com/api/v10";
const MAX_RETRIES = 3;
const MAX_DELAY_MS = 10_000;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Repeating these methods is safe; 429 responses are safe to retry for any method. */
const idempotent = (method: string) =>
  ["GET", "HEAD", "OPTIONS", "DELETE", "PATCH"].includes(method.toUpperCase());

/** Prefer Discord's own headers, then fall back to exponential backoff. */
function retryDelay(res: Response | null, attempt: number): number {
  const retryAfter = res?.headers.get("retry-after");
  if (retryAfter) {
    const seconds = Number(retryAfter);
    if (Number.isFinite(seconds)) return Math.min(Math.max(0, seconds * 1000), MAX_DELAY_MS);
    const at = Date.parse(retryAfter);
    if (!Number.isNaN(at)) return Math.min(Math.max(0, at - Date.now()), MAX_DELAY_MS);
  }

  const resetAfter = res?.headers.get("x-ratelimit-reset-after");
  if (resetAfter) {
    const seconds = Number(resetAfter);
    if (Number.isFinite(seconds)) return Math.min(Math.ceil(seconds * 1000) + 50, MAX_DELAY_MS);
  }

  return Math.min(250 * 2 ** attempt, MAX_DELAY_MS);
}

/**
 * Build a Discord API client bound to a bot token.
 *
 * Responses are normalized: parsed JSON on success, `{ error, detail }` on
 * failure. Rate limits (429) and transient 5xx responses are retried with
 * bounded backoff, so tool handlers never have to think about fetch details.
 */
export function makeClient(token: string): Call {
  return async function call(method, path, body, reason) {
    const headers: Record<string, string> = {
      Authorization: `Bot ${token}`,
      "User-Agent": "DiscordBot (AgentCord, 0.3)",
    };

    // FormData carries its own multipart Content-Type (with boundary) — let
    // fetch set it. Only JSON bodies get an explicit Content-Type.
    const isForm = typeof FormData !== "undefined" && body instanceof FormData;
    if (!isForm && body !== undefined) headers["Content-Type"] = "application/json";
    if (reason) headers["X-Audit-Log-Reason"] = encodeURIComponent(reason.slice(0, 512));

    const payload = body === undefined || isForm ? (body as BodyInit | undefined) : JSON.stringify(body);

    for (let attempt = 0; ; attempt++) {
      try {
        const res = await fetch(API + path, { method, headers, body: payload });
        const text = await res.text();
        let data: unknown = text;
        try {
          data = text ? JSON.parse(text) : {};
        } catch {
          /* non-JSON body — leave as text */
        }

        if (res.status === 204) return { ok: true };

        // A 429 means Discord rejected the request before doing any work, so
        // it's always safe to retry. 5xx may have partially executed — only
        // retry when repeating the method can't create a duplicate resource.
        const retryable = res.status === 429 || (res.status >= 500 && idempotent(method));
        if (retryable && attempt < MAX_RETRIES) {
          await sleep(retryDelay(res, attempt));
          continue;
        }

        if (!res.ok) {
          return {
            error: res.status,
            detail: data,
            ...(res.status === 429 ? { retry_after_ms: retryDelay(res, attempt) } : {}),
          };
        }
        return data;
      } catch (e: any) {
        if (idempotent(method) && attempt < MAX_RETRIES) {
          await sleep(retryDelay(null, attempt));
          continue;
        }
        return { error: 0, detail: String(e?.message ?? e) };
      }
    }
  };
}

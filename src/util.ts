// SPDX-FileCopyrightText: 2026 nyxgoober <nyxgoober@duck.com>
// SPDX-License-Identifier: AGPL-3.0-or-later

import { z } from "zod";
import { describeError, format } from "./format";
import { TOOL_DESCRIPTIONS } from "./tools/descriptions";

// ---------------------------------------------------------------------------
// Core types
// ---------------------------------------------------------------------------

export interface Env {
  DISCORD_BOT_TOKEN: string;
  MCP_SECRET: string;
}

/** Discord API client: parsed JSON on success, { error, detail } on failure. */
export type Call = (
  method: string,
  path: string,
  body?: unknown,
  reason?: string
) => Promise<any>;

/** The only McpServer surface the tool modules need (MCP SDK v2). */
export interface ToolServer {
  registerTool(...args: any[]): any;
}

export type ToolFn = (args: any) => Promise<unknown>;

// ---------------------------------------------------------------------------
// Reusable argument schemas
// ---------------------------------------------------------------------------

export const reason = z.string().max(512).optional().describe("Audit log reason");
export const gid = z.string().describe("Guild (server) ID");
export const cid = z.string().describe("Channel ID");
export const uid = z.string().describe("User ID");
export const rid = z.string().describe("Role ID");
export const mid = z.string().describe("Message ID");
export const permNames = z.array(z.string()).describe('Permission names, e.g. ["SEND_MESSAGES"]');

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Drop undefined fields so Discord doesn't receive nulls it didn't ask for. */
export const clean = (o: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

type QueryValue = string | number | boolean | undefined | null | (string | number)[];

/** Build a query string, skipping empty values and joining arrays with commas. */
export function query(params: Record<string, QueryValue>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null) continue;
    q.set(k, Array.isArray(v) ? v.join(",") : String(v));
  }
  return q.toString();
}

/** "#rrggbb" | int -> int */
export const toColor = (c?: string | number) =>
  c === undefined ? undefined : typeof c === "number" ? c : parseInt(c.replace("#", ""), 16);

/** Every get_/list_/read_ tool only issues GET requests. */
const READ_ONLY = /^(get|list|read)_/;
/** Writes that only add something and never overwrite or remove. */
const ADDITIVE = /^(create_|send_message$|execute_webhook$|add_|pin_message$)/;

/** MCP hints that let clients run reads without asking and confirm the rest. */
export function annotations(name: string) {
  const readOnly = READ_ONLY.test(name);
  const title = name.replace(/_/g, " ");
  return {
    title: title[0].toUpperCase() + title.slice(1),
    readOnlyHint: readOnly,
    destructiveHint: !readOnly && !ADDITIVE.test(name),
    idempotentHint: readOnly,
    openWorldHint: true,
  };
}

/**
 * Register a tool with SDK v2's config object, JSON-encode the result and
 * mark failures with `isError` so clients/models can tell success from error.
 */
export function makeT(server: ToolServer) {
  return (name: string, schema: Record<string, z.ZodTypeAny>, fn: ToolFn) =>
    server.registerTool(
      name,
      {
        description: TOOL_DESCRIPTIONS[name] ?? name.replace(/_/g, " "),
        inputSchema: z.object(schema),
        annotations: annotations(name),
      },
      async (args: any) => {
        let out: unknown;
        let failed = false;
        try {
          out = await fn(args);
        } catch (e: any) {
          out = { error: 0, detail: String(e?.message ?? e) };
          failed = true;
        }
        // The API client returns { error, detail } instead of throwing.
        if (out && typeof out === "object" && "error" in out) failed = true;
        const result = failed ? describeError(out as any) : format(out);

        return {
          content: [{ type: "text" as const, text: JSON.stringify(result) }],
          ...(failed ? { isError: true as const } : {}),
        };
      }
    );
}

// ---------------------------------------------------------------------------
// Attachment helpers (Discord wants data URIs for emoji, avatars, sounds)
// ---------------------------------------------------------------------------

export async function fetchBytes(url: string, maxBytes: number) {
  if (!url.startsWith("https://")) throw new Error("Only https:// URLs are allowed");
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Fetching ${url} failed: ${r.status}`);
  const buf = await r.arrayBuffer();
  if (buf.byteLength > maxBytes) throw new Error(`File too large (${buf.byteLength} > ${maxBytes} bytes)`);
  const type = r.headers.get("content-type")?.split(";")[0] ?? "application/octet-stream";
  return { buf, type };
}

export function toBase64(buf: ArrayBuffer) {
  const b = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}

export async function dataUri(url: string, maxBytes: number) {
  const { buf, type } = await fetchBytes(url, maxBytes);
  return `data:${type};base64,${toBase64(buf)}`;
}

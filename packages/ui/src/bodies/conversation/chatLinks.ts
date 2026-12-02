import { entryFromPath } from "../../nav/routes"
import { WEB_ORIGIN, webOrigin } from "../../primitives/externalUrls"
import { mentionScanRegex } from "./mentionMatch"
import { normalizeHandle } from "../mentionText"

export type ChatLinkTarget =
  { kind: "internal"; path: string; url: string } | { kind: "external"; url: string }

export type ChatBodyToken =
  | { kind: "text"; text: string }
  | { kind: "mention"; text: string; handle: string; userId: string | null }
  | { kind: "link"; text: string; target: ChatLinkTarget }

export interface TokenizeChatBodyOptions {
  mentions?: ReadonlyMap<string, string | null>
  origins?: readonly string[]
}

const HTTPS_URL_SCAN = /https:\/\/[^\s]+/gi
const HTTPS_ORIGIN = /^https:\/\/([^/?#]*)/i
const HOST = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*(:\d{1,5})?$/

const TRAILING_NOISE = new Set([
  ".",
  ",",
  ";",
  ":",
  "!",
  "?",
  "'",
  '"',
  "“",
  "”",
  "‘",
  "’",
  "…",
  "*",
  "_",
  "~",
  "<",
  ">",
])
const CLOSERS: Record<string, string> = { ")": "(", "]": "[", "}": "{" }

const HTTPS_DEFAULT_PORT = ":443"

interface ParsedHttpsUrl {
  origin: string
  path: string
}

function occurrences(text: string, ch: string): number {
  let n = 0
  for (let i = 0; i < text.length; i += 1) if (text[i] === ch) n += 1
  return n
}

export function trimUrlPunctuation(raw: string): string {
  let end = raw.length
  while (end > 0) {
    const ch = raw[end - 1] as string
    if (TRAILING_NOISE.has(ch)) {
      end -= 1
      continue
    }
    const opener = CLOSERS[ch]
    if (opener !== undefined) {
      const slice = raw.slice(0, end)
      if (occurrences(slice, ch) > occurrences(slice, opener)) {
        end -= 1
        continue
      }
    }
    break
  }
  return raw.slice(0, end)
}

export function parseHttpsUrl(url: string): ParsedHttpsUrl | null {
  const match = HTTPS_ORIGIN.exec(url)
  if (!match) return null
  const rawAuthority = match[1] as string
  if (rawAuthority.length === 0 || rawAuthority.includes("@")) return null
  const authority = rawAuthority.toLowerCase()
  if (!HOST.test(authority)) return null
  const host = authority.endsWith(HTTPS_DEFAULT_PORT)
    ? authority.slice(0, -HTTPS_DEFAULT_PORT.length)
    : authority
  if (host.length === 0) return null
  const rest = url.slice(match[0].length)
  return { origin: `https://${host}`, path: rest.length > 0 ? rest : "/" }
}

export function normalizeLinkOrigin(origin: string): string | null {
  return parseHttpsUrl(origin)?.origin ?? null
}

let cachedAppOrigins: readonly string[] | null = null
let cachedForOrigin: string | null = null

export function appLinkOrigins(): readonly string[] {
  const configured = webOrigin()
  if (cachedAppOrigins !== null && cachedForOrigin === configured) return cachedAppOrigins
  const origins: string[] = []
  for (const candidate of [WEB_ORIGIN, configured]) {
    const normalized = normalizeLinkOrigin(candidate)
    if (normalized !== null && !origins.includes(normalized)) origins.push(normalized)
  }
  const location = (globalThis as { location?: { origin?: unknown } }).location
  const here = typeof location?.origin === "string" ? normalizeLinkOrigin(location.origin) : null
  if (here !== null && !origins.includes(here)) origins.push(here)
  cachedAppOrigins = origins
  cachedForOrigin = configured
  return origins
}

export function resolveChatLinkTarget(url: string, origins: readonly string[]): ChatLinkTarget {
  const parsed = parseHttpsUrl(url)
  if (parsed === null) return { kind: "external", url }
  const allowed = origins.some((candidate) => normalizeLinkOrigin(candidate) === parsed.origin)
  if (!allowed) return { kind: "external", url }
  if (entryFromPath(parsed.path) === null) return { kind: "external", url }
  return { kind: "internal", path: parsed.path, url }
}

export function mentionLookup(
  mentions: readonly { id: string; handle: string }[] | undefined,
  cityHandle?: string | null,
): Map<string, string | null> {
  const byHandle = new Map<string, string | null>()
  if (cityHandle) {
    const city = normalizeHandle(cityHandle)
    if (city.length > 0) byHandle.set(city, null)
  }
  for (const mention of mentions ?? []) {
    const handle = normalizeHandle(mention.handle)
    if (handle.length > 0 && !byHandle.has(handle)) byHandle.set(handle, mention.id)
  }
  return byHandle
}

interface Span {
  start: number
  end: number
  token: ChatBodyToken
}

function linkSpans(body: string, origins: readonly string[]): Span[] {
  const spans: Span[] = []
  const re = new RegExp(HTTPS_URL_SCAN.source, HTTPS_URL_SCAN.flags)
  let match: RegExpExecArray | null
  while ((match = re.exec(body)) !== null) {
    const raw = match[0]
    const text = trimUrlPunctuation(raw)
    if (parseHttpsUrl(text) === null) continue
    spans.push({
      start: match.index,
      end: match.index + text.length,
      token: { kind: "link", text, target: resolveChatLinkTarget(text, origins) },
    })
  }
  return spans
}

function mentionSpans(body: string, mentions: ReadonlyMap<string, string | null>): Span[] {
  if (mentions.size === 0) return []
  const re = mentionScanRegex([...mentions.keys()])
  const spans: Span[] = []
  let match: RegExpExecArray | null
  while ((match = re.exec(body)) !== null) {
    const start = match.index + (match[1] ?? "").length
    const handle = match[2] as string
    spans.push({
      start,
      end: re.lastIndex,
      token: { kind: "mention", text: `@${handle}`, handle, userId: mentions.get(handle) ?? null },
    })
  }
  return spans
}

export function tokenizeChatBody(
  body: string,
  options: TokenizeChatBodyOptions = {},
): ChatBodyToken[] {
  const origins = options.origins ?? []
  const links = linkSpans(body, origins)
  const mentions = mentionSpans(body, options.mentions ?? new Map()).filter(
    (span) => !links.some((link) => span.start < link.end && link.start < span.end),
  )
  const spans = [...links, ...mentions].sort((a, b) => a.start - b.start)
  const out: ChatBodyToken[] = []
  let cursor = 0
  for (const span of spans) {
    if (span.start > cursor) out.push({ kind: "text", text: body.slice(cursor, span.start) })
    out.push(span.token)
    cursor = span.end
  }
  if (cursor < body.length) out.push({ kind: "text", text: body.slice(cursor) })
  if (out.length === 0) out.push({ kind: "text", text: body })
  return out
}

/**
 * Drops the links already drawn as an embed under the text: the card is the link, so the raw URL is not
 * repeated. The whitespace on both sides of a dropped link closes to one break, a newline when either side
 * had one, so "see <url> here" reads "see here" and no blank line is left at either end.
 */
export function trimAroundEmbeds(
  tokens: readonly ChatBodyToken[],
  embedded: ReadonlySet<string>,
): ChatBodyToken[] {
  const kept: ChatBodyToken[] = []
  let gap = false
  let anyDropped = false
  for (const token of tokens) {
    if (token.kind === "link" && embedded.has(token.text)) {
      gap = true
      anyDropped = true
      continue
    }
    const last = kept.at(-1)
    if (token.kind === "text" && last === undefined && gap) {
      const text = token.text.trimStart()
      if (text.length === 0) continue
      kept.push({ kind: "text", text })
    } else if (token.kind === "text" && last?.kind === "text") {
      const text = gap ? closeGap(last.text, token.text) : last.text + token.text
      kept[kept.length - 1] = { kind: "text", text }
    } else {
      kept.push(token)
    }
    gap = false
  }
  const last = kept.at(-1)
  if (anyDropped && last?.kind === "text") {
    const text = last.text.trimEnd()
    if (text.length > 0) kept[kept.length - 1] = { kind: "text", text }
    else kept.pop()
  }
  return kept
}

function closeGap(before: string, after: string): string {
  const head = before.trimEnd()
  const tail = after.trimStart()
  const space = before.slice(head.length) + after.slice(0, after.length - tail.length)
  return head + (space.includes("\n") ? "\n" : space.length > 0 ? " " : "") + tail
}

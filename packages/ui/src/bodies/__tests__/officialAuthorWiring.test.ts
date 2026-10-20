import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { surfaceSource } from "../../__tests__/sourceGuards"

const read = (relative: string): string => readFileSync(new URL(relative, import.meta.url), "utf8")

const code = (source: string): string =>
  source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")

const BADGED_BYLINES: ReadonlyArray<readonly [string, string, number]> = [
  ["../post/PostByline.tsx", "identity", 1],
  ["../EmbeddedPost.tsx", "identity", 1],
  ["../conversation/ChatLinkEmbeds.tsx", "profile", 1],
]

/** Every person list (search, people, followers, rosters, blocked, leaderboard) draws PersonRow. */
const PERSON_ROW = "../../primitives/PersonRow.tsx"
const PERSON_LISTS = ["../RosterRow.tsx", "../ConnectionsBody.tsx", "../SocialBody.tsx", "../BlockedAccountsBody.tsx"]

const count = (source: string, needle: string): number => source.split(needle).length - 1

describe("the official account's check renders wherever a name renders with a badge", () => {
  it("every post face draws its name through the shared byline", () => {
    for (const file of ["../PostCard.tsx", "../thread/ThreadReplyRow.tsx", "../thread/ThreadFocalPost.tsx"]) {
      expect(code(read(file)), file).toContain("<PostByline")
    }
    expect(code(read("../conversation/ChatLinkEmbeds.tsx"))).toContain("<EmbeddedPostHeader")
  })

  it.each(BADGED_BYLINES)("%s puts the check next to %s's name", (file, subject, sites) => {
    const src = code(read(file))
    expect(src).toMatch(/import \{[^}]*\bVerifiedBadge\b[^}]*\} from "[./]+primitives(\/VerifiedBadge)?"/)
    expect(count(src, `{${subject}.official ? <VerifiedBadge size="sm" /> : null}`)).toBe(sites)
  })

  it("the shared person row badges the name, and every person list draws that row", () => {
    const row = code(read(PERSON_ROW))
    expect(row).toMatch(/import \{ VerifiedBadge \} from "\.\/VerifiedBadge"/)
    expect(count(row, '{person.official ? <VerifiedBadge size="sm" /> : null}')).toBe(1)
    for (const file of PERSON_LISTS) {
      expect(code(read(file)), file).toMatch(/<PersonRow\b/)
    }
  })

  it("the chat bubble badges the sender name from the server flag", () => {
    const src = code(read("../conversation/MessageBubble.tsx"))
    expect(src).toMatch(/if \(!from\.official\) return name/)
    expect(src).toMatch(/<View style=\{styles\.whoRow\}>\s*\{name\}\s*<VerifiedBadge size="sm" \/>\s*<\/View>/)
  })

  it("the profile header badges the name from the server flag", () => {
    const src = code(read("../profile/ProfileHeader.tsx"))
    expect(src).toMatch(/\{profile\.official \? \(\s*<>\s*\{"\\u00a0"\}\s*<View style=\{styles\.badge\}>\s*<VerifiedBadge size="md" \/>/)
    expect(code(surfaceSource("personDetail"))).toMatch(/<ProfileHeader\b/)
  })

  it("never keys the mark on a handle, display name or id literal", () => {
    const sources: ReadonlyArray<readonly [string, string]> = [
      ...[...BADGED_BYLINES.map(([f]) => f), PERSON_ROW, "../profile/ProfileHeader.tsx", "../conversation/MessageBubble.tsx"].map(
        (f) => [f, read(f)] as const,
      ),
      ["../PersonDetailBody.tsx", surfaceSource("personDetail")],
    ]
    for (const [file, source] of sources) {
      const src = code(source)
      expect(src, file).not.toMatch(/["'`]@?civfix["'`]/i)
      expect(src, file).not.toMatch(/00000000-0000-4000-8000-/)
    }
  })
})

describe("block is never offered against the official account", () => {
  it("the chat bubble derives blockability from isBlockableAuthor", () => {
    const src = code(read("../conversation/MessageBubble.tsx"))
    expect(src).toContain("authorBlockable: isBlockableAuthor(from),")
  })

  it("the profile menu drops Block for the official account and keeps Flag; Unblock is an inline button", () => {
    const src = code(surfaceSource("personDetail"))
    expect(src).toMatch(
      /profile\.blockedByMe\s*\?\s*\[reportMenuItem\]\s*:\s*profile\.official\s*\?\s*\[reportMenuItem\]\s*:\s*\[blockMenuItem, reportMenuItem\]/,
    )
    expect(src).toMatch(/onUnblock=\{onUnblock\}/)
  })
})

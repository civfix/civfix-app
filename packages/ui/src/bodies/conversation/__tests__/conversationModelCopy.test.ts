import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { AppError, ErrorCode } from "@civfix/contract"
import { contrastRatio } from "@civfix/tokens/chip-contrast"
import { editErrorCopyKey } from "../conversationModel"
import { makeThemeColors } from "../../../theme/schemes"

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8")
const code = (source: string): string =>
  source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")

describe("sender names", () => {
  for (const scheme of ["light", "dark"] as const) {
    it(`reads the secondary ink at 4.5:1 on the ${scheme} transcript and bubble`, () => {
      const { textMuted, bg, surface } = makeThemeColors(scheme)
      expect(contrastRatio(textMuted, bg)).toBeGreaterThanOrEqual(4.5)
      expect(contrastRatio(textMuted, surface)).toBeGreaterThanOrEqual(4.5)
    })
  }

  it("names a sender in the secondary ink, never a hue per sender", () => {
    const styles = code(read("../bubbleStyles.ts"))
    expect(styles).toMatch(/const captionStrong = \{[\s\S]*?color: t\.colors\.textMuted,/)
    expect(styles).toMatch(/who: \{\s*\.\.\.captionStrong,/)
    const bubble = code(read("../MessageBubble.tsx"))
    expect(bubble).not.toMatch(/senderNameColor|senderColor|avatarGradient/)
    expect(bubble).toMatch(/style=\{\[styles\.who, from\.official \? styles\.whoBadged : null\]\}/)
    const typing = code(read("../TypingBubble.tsx"))
    expect(typing).toContain("style={styles.who}")
  })

  it("puts the sender's face beside the last message of their run, only in rooms with several people", () => {
    const bubble = code(read("../MessageBubble.tsx"))
    expect(bubble).toContain(
      'const withAvatar = isGroup && !mine && !pinnedOnlyView && message.kind !== "system"',
    )
    expect(bubble).toMatch(/\{showAvatar && from \? \(\s*<Avatar/)
    expect(bubble.match(/<RunAvatarFrame from=\{from\} showAvatar=\{groupEnd\}>/g)).toHaveLength(2)
    expect(bubble).toContain("size={RUN_AVATAR_SIZE}")
    expect(code(read("../bubbleStyles.ts"))).toContain("export const RUN_AVATAR_SIZE = 24")
  })
})

describe("the ring on the message being edited", () => {
  for (const scheme of ["light", "dark"] as const) {
    it(`clears 3:1 against the ${scheme} transcript and a received bubble`, () => {
      const { textMuted, bg, surface } = makeThemeColors(scheme)
      expect(contrastRatio(textMuted, bg)).toBeGreaterThanOrEqual(3)
      expect(contrastRatio(textMuted, surface)).toBeGreaterThanOrEqual(3)
    })
  }

  it("is drawn in that ink", () => {
    expect(code(read("../bubbleStyles.ts"))).toMatch(
      /bubbleEditing: \{\s*borderWidth: EDITING_RING,\s*borderColor: t\.colors\.textMuted,/,
    )
  })
})

describe("edit-save failure copy", () => {
  it("says the message is gone when the edit target no longer exists", () => {
    expect(
      editErrorCopyKey(new AppError(ErrorCode.NOT_FOUND, "That message is no longer available.")),
    ).toBe("composer.edit_unavailable")
  })

  it("falls back to the localized save error for every other failure", () => {
    expect(editErrorCopyKey(new AppError(ErrorCode.FORBIDDEN, "raw server text"))).toBe(
      "composer.save_error",
    )
    expect(editErrorCopyKey(new Error("Network request failed"))).toBe("composer.save_error")
    expect(editErrorCopyKey(undefined)).toBe("composer.save_error")
  })

  it("never toasts the error's own (English, possibly server) message", () => {
    const hook = code(read("../useComposerMode.ts"))
    expect(hook).not.toContain("err.message")
    expect(hook).toContain('toast.show(t(editErrorCopyKey(err)), { variant: "error" })')
  })
})

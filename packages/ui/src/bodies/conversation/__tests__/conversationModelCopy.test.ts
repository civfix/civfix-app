import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { AppError, ErrorCode } from "@civfix/contract"
import { editErrorCopyKey } from "../conversationModel"

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8")
const code = (source: string): string =>
  source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")

describe("sender names", () => {
  it("names a sender in the secondary ink with a face beside the run, never a hue per sender", () => {
    const bubble = code(read("../MessageBubble.tsx"))
    expect(bubble).not.toContain("senderNameColor")
    expect(bubble).toContain("size={AVATAR_SIZE.inline}")
    const typing = code(read("../TypingBubble.tsx"))
    expect(typing).toContain("style={styles.who}")
  })
})

describe("edit-save failure copy", () => {
  it("says the message is gone when the edit target no longer exists", () => {
    expect(editErrorCopyKey(new AppError(ErrorCode.NOT_FOUND, "That message is no longer available."))).toBe(
      "composer.edit_unavailable",
    )
  })

  it("falls back to the localized save error for every other failure", () => {
    expect(editErrorCopyKey(new AppError(ErrorCode.FORBIDDEN, "raw server text"))).toBe("composer.save_error")
    expect(editErrorCopyKey(new Error("Network request failed"))).toBe("composer.save_error")
    expect(editErrorCopyKey(undefined)).toBe("composer.save_error")
  })

  it("never toasts the error's own (English, possibly server) message", () => {
    const hook = code(read("../useComposerMode.ts"))
    expect(hook).not.toContain("err.message")
    expect(hook).toContain('toast.show(t(editErrorCopyKey(err)), { variant: "error" })')
  })
})

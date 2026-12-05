import { execFileSync } from "node:child_process"
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"

const source = readFileSync(new URL("./generate-og-image.mjs", import.meta.url), "utf8")

describe("generate-og-image", () => {
  it("never calls process.exit inside the render loop, whose finally removes the temp dir", () => {
    const start = source.indexOf("\ntry {")
    const end = source.indexOf("} finally {", start)
    expect(start).toBeGreaterThan(-1)
    expect(end).toBeGreaterThan(start)
    expect(source.slice(start, end)).not.toContain("process.exit(")
  })
})

/** @param {string} file */
function pngSize(file) {
  const bytes = readFileSync(file)
  expect(bytes.subarray(0, 8)).toEqual(
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  )
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
}

describe("generate-og-image run", () => {
  // The real script in a scratch copy of the app, so a run never rewrites the committed images.
  it("T6: writes the christmas touch icon at 180x180 alongside today's", () => {
    const appDir = join(fileURLToPath(new URL(".", import.meta.url)), "..")
    const tree = mkdtempSync(join(tmpdir(), "civfix-og-test-"))
    try {
      mkdirSync(join(tree, "scripts"))
      mkdirSync(join(tree, "public", "fonts"), { recursive: true })
      for (const file of ["generate-og-image.mjs", "postbuild-gates.mjs"]) {
        copyFileSync(join(appDir, "scripts", file), join(tree, "scripts", file))
      }
      for (const file of [
        "favicon.svg",
        "favicon-christmas.svg",
        "fonts/Baloo2_800ExtraBold.woff2",
      ]) {
        copyFileSync(join(appDir, "public", file), join(tree, "public", file))
      }
      symlinkSync(join(appDir, "..", "..", "node_modules"), join(tree, "node_modules"), "dir")

      execFileSync(process.execPath, [join(tree, "scripts", "generate-og-image.mjs")], {
        stdio: "pipe",
      })

      expect(pngSize(join(tree, "public", "apple-touch-icon-christmas.png"))).toEqual({
        width: 180,
        height: 180,
      })
      expect(pngSize(join(tree, "public", "apple-touch-icon.png"))).toEqual({
        width: 180,
        height: 180,
      })
    } finally {
      rmSync(tree, { recursive: true, force: true })
    }
  }, 120_000)
})

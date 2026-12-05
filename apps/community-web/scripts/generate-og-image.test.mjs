import { execFileSync } from "node:child_process"
import {
  chmodSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs"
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

// Stands in for Chrome: CI runners have no usable Chrome sandbox, and the script's own work is choosing
// each target's page, size and file. It writes a PNG of the requested window size where the screenshot
// goes, and keeps the page it was given beside it.
const FAKE_CHROME = `#!/usr/bin/env node
const { copyFileSync, writeFileSync } = require("node:fs")
const zlib = require("node:zlib")
const arg = (name) => process.argv.find((a) => a.startsWith("--" + name + "="))?.slice(name.length + 3)
const [width, height] = arg("window-size").split(",").map(Number)
const out = arg("screenshot")
copyFileSync(new URL(process.argv[process.argv.length - 1]), out + ".html")
const chunk = (type, data) => {
  const head = Buffer.alloc(8)
  head.writeUInt32BE(data.length, 0)
  head.write(type, 4, "ascii")
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(zlib.crc32(Buffer.concat([head.subarray(4), data])), 0)
  return Buffer.concat([head, data, crc])
}
const ihdr = Buffer.alloc(13)
ihdr.writeUInt32BE(width, 0)
ihdr.writeUInt32BE(height, 4)
ihdr.set([8, 0, 0, 0, 0], 8)
const rows = Buffer.alloc((width + 1) * height)
writeFileSync(out, Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk("IHDR", ihdr),
  chunk("IDAT", zlib.deflateSync(rows)),
  chunk("IEND", Buffer.alloc(0)),
]))
`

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
      const chrome = join(tree, "fake-chrome.cjs")
      writeFileSync(chrome, FAKE_CHROME)
      chmodSync(chrome, 0o755)

      execFileSync(process.execPath, [join(tree, "scripts", "generate-og-image.mjs")], {
        stdio: "pipe",
        env: { ...process.env, CHROME_BIN: chrome },
      })

      expect(pngSize(join(tree, "public", "apple-touch-icon-christmas.png"))).toEqual({
        width: 180,
        height: 180,
      })
      expect(pngSize(join(tree, "public", "apple-touch-icon.png"))).toEqual({
        width: 180,
        height: 180,
      })
      // Each icon is drawn from its own pin: the ornament pin for christmas, today's pin otherwise.
      const pinBody = (/** @type {string} */ svg) =>
        readFileSync(join(appDir, "public", svg), "utf8").split("<svg")[1]
      const page = (/** @type {string} */ png) =>
        readFileSync(join(tree, "public", `${png}.html`), "utf8")
      expect(page("apple-touch-icon-christmas.png")).toContain(pinBody("favicon-christmas.svg"))
      expect(page("apple-touch-icon.png")).toContain(pinBody("favicon.svg"))
    } finally {
      rmSync(tree, { recursive: true, force: true })
    }
  }, 120_000)
})

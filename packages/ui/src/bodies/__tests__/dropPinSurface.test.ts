import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const SRC = readFileSync(new URL("../DropPinBody.tsx", import.meta.url), "utf8")

const catalog = (locale: string): { dropPin: Record<string, unknown> } =>
  JSON.parse(
    readFileSync(new URL(`../../i18n/locales/${locale}/map-ui.json`, import.meta.url), "utf8"),
  ) as { dropPin: Record<string, unknown> }

describe("the drop-pin menu offers one thing to do with the spot", () => {
  it("offers 'Report a problem here' as its one primary Button, no action card around it", () => {
    expect(SRC).toContain('<Button label={t("dropPin.report.title")} icon={iconMap.Camera} onPress={onReport} />')
    expect(SRC.match(/<Button label=/g) ?? []).toHaveLength(1)
    expect(SRC).not.toContain("ActionCard")
  })

  it("confirms the discard in the one ConfirmSheet, and keeps 'Keep editing' true to its word", () => {
    expect(SRC).toContain("<ConfirmSheet")
    expect(SRC).toContain('confirmLabel={t("dropPin.confirm.discard")}')
    expect(SRC).toContain("onConfirm={onConfirmReset}")
    expect(SRC).toContain('cancelLabel={t("dropPin.confirm.keep")}')
    expect(SRC).toMatch(/const onKeepEditing = useCallback\(\(\) => \{\s*setConfirmReset\(false\)\s*openReportFlow\(\)/)
  })

  it("no longer hosts an event from the pin", () => {
    expect(SRC).not.toContain("dropPin.host")
    expect(SRC).not.toContain("onHost")
    expect(SRC).not.toMatch(/kind: "create-cleanup"/)
  })

  it("still cancels back off the map, and still guards an unfinished report", () => {
    expect(SRC).toContain('t("dropPin.cancel")')
    expect(SRC).toContain("planDropPinReportSeed")
  })

  it("carries no orphaned host copy in any of the four catalogs", () => {
    for (const locale of ["en", "es", "de", "ko"]) {
      const dropPin = catalog(locale).dropPin
      expect(dropPin.host, `${locale} still ships dropPin.host`).toBeUndefined()
      expect(dropPin.report).toBeTruthy()
    }
  })
})

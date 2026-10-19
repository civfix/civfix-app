import type { EventKind } from "@civfix/contract"
import { categoryColor, cleanupColorFor, colorSchemes, type ColorSchemeName } from "@civfix/tokens"
import { contrastRatio } from "@civfix/tokens/chip-contrast"
import { basemapPaper } from "../mapStyle"
import { DROP_PIN_GLYPH, PIN_GLYPHS, glyphForCategory } from "./glyphs"

/** WCAG 1.4.11 non-text contrast: a pin must read against the basemap, a glyph against its pin. */
export const PIN_NON_TEXT_CONTRAST = 3

export type PinTarget =
  | { kind: "event"; eventKind: EventKind }
  | { kind: "report"; category: string | null }

export interface PinAppearance {
  fill: string
  glyph: string
}

export function eventPinTarget(eventKind: EventKind): PinTarget {
  return { kind: "event", eventKind }
}

export function reportPinTarget(category: string | null | undefined): PinTarget {
  return { kind: "report", category: category ?? null }
}

export function pinAppearanceFor(target: PinTarget, scheme: ColorSchemeName): PinAppearance {
  if (target.kind === "event") {
    // Every event pin shares the one event hue; the glyph tells a cleanup from other volunteering, so
    // no second event hue competes with the eight report categories.
    const glyph = target.eventKind === "other_volunteer" ? PIN_GLYPHS.other_volunteer! : PIN_GLYPHS.cleanup!
    return { fill: cleanupColorFor(scheme), glyph }
  }
  if (!target.category) {
    return { fill: colorSchemes[scheme].role.action, glyph: DROP_PIN_GLYPH }
  }
  return { fill: categoryColor(target.category, scheme), glyph: glyphForCategory(target.category) }
}

export type ClusterTone = "reports" | "events"

export interface ClusterBubbleAppearance {
  fill: string
  label: string
}

export function clusterToneFor(reportCount: number, eventCount: number): ClusterTone {
  return reportCount <= 0 && eventCount > 0 ? "events" : "reports"
}

/** Whichever of the scheme's text ink or `onAction` reads better on `fill`, for a glyph, count or check. */
export function inkOnFill(fill: string, scheme: ColorSchemeName, onAction: string): string {
  const key = `${scheme}|${onAction}|${fill}`
  const known = inkByFill.get(key)
  if (known !== undefined) return known
  const ink = colorSchemes[scheme].role.text
  const chosen = contrastRatio(ink, fill) >= contrastRatio(onAction, fill) ? ink : onAction
  inkByFill.set(key, chosen)
  return chosen
}

// Every rendered pin asks both questions; the fills are the finite token set, so each answer is scored once.
const inkByFill = new Map<string, string>()
const outlineByScheme = new Map<ColorSchemeName, string | null>()

function pinFillsOf(scheme: ColorSchemeName): string[] {
  const { role, category } = colorSchemes[scheme]
  return [...Object.keys(category).map((key) => categoryColor(key, scheme)), cleanupColorFor(scheme), role.action]
}

/**
 * The pin body outline for a scheme, or null when every pin fill already clears the basemap on its own.
 * One outline for all pins in a scheme (not per fill) so the pin family keeps a single silhouette.
 */
export function pinOutlineFor(scheme: ColorSchemeName): string | null {
  if (outlineByScheme.has(scheme)) return outlineByScheme.get(scheme) ?? null
  const outline = scoreOutline(scheme)
  outlineByScheme.set(scheme, outline)
  return outline
}

function scoreOutline(scheme: ColorSchemeName): string | null {
  const ground = basemapPaper(scheme)
  if (pinFillsOf(scheme).every((fill) => contrastRatio(fill, ground) >= PIN_NON_TEXT_CONTRAST)) return null
  const { text, bg } = colorSchemes[scheme].role
  return contrastRatio(text, ground) >= contrastRatio(bg, ground) ? text : bg
}

export function clusterBubbleAppearance(
  tone: ClusterTone,
  scheme: ColorSchemeName,
  onAction: string,
): ClusterBubbleAppearance {
  const fill =
    tone === "events"
      ? pinAppearanceFor(eventPinTarget("cleanup"), scheme).fill
      : colorSchemes[scheme].role.action
  return { fill, label: inkOnFill(fill, scheme, onAction) }
}

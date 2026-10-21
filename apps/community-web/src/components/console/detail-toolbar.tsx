"use client"

import { useEffect, useState } from "react"
import { ChevronLeft, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { ConsoleLink } from "@/features/host/layout/console-link"

import { CONSOLE_ROOT } from "./route"

/**
 * The app's detail toolbar (`DetailHeaderFrame` + `ScreenHeader`) for the console's phone layout, so a console
 * page and an app page put the chevron and the title on the same x: the frame's 14pt sides
 * (`SHEET_HEADER_SIDE_PAD`), a 44pt row, the 44pt leading box pulled 12pt into the side so its 24pt glyph sits on
 * the gutter, a 4pt gap, then the title in title3.
 */
export const DETAIL_TOOLBAR_ROW_CLASS = "flex min-h-11 items-center gap-token-1 px-[14px]"
export const DETAIL_TOOLBAR_TITLE_CLASS = "min-w-0 flex-1 truncate text-title3 font-semibold text-console-ink"

const LEADING_CLASS =
  "-ml-token-3 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-pill text-console-ink transition-colors duration-d1 hover:bg-console-surface-alt focus-visible:outline-none focus-visible:shadow-console-ring"

export type DetailToolbarLeadingKind = "back" | "close"

type LeadingTarget = { href: string; onPress?: never } | { onPress: () => void; href?: never }

export type DetailToolbarLeadingProps = LeadingTarget & {
  kind?: DetailToolbarLeadingKind
  label: string
}

/** The one leading control: a bare chevron (a pushed page) or cross (a task the person can abandon). */
export function DetailToolbarLeading({ kind = "back", label, href, onPress }: DetailToolbarLeadingProps) {
  const Glyph = kind === "close" ? X : ChevronLeft
  const glyph = <Glyph aria-hidden className="h-6 w-6" />
  if (href === undefined) {
    return (
      <button type="button" aria-label={label} title={label} onClick={onPress} className={LEADING_CLASS}>
        {glyph}
      </button>
    )
  }
  // A way up out of the console (to the app) is a full page load, not a step inside the console's router.
  return href.startsWith(CONSOLE_ROOT) ? (
    <ConsoleLink href={href} aria-label={label} className={LEADING_CLASS}>
      {glyph}
    </ConsoleLink>
  ) : (
    <a href={href} aria-label={label} className={LEADING_CLASS}>
      {glyph}
    </a>
  )
}

/** The scroll edge: the toolbar draws its hairline only while content is under it, as the app's does. */
export function useWindowScrolled(): boolean {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 0)
    update()
    window.addEventListener("scroll", update, { passive: true })
    return () => window.removeEventListener("scroll", update)
  }, [])
  return scrolled
}

export function scrollEdgeClass(scrolled: boolean): string {
  return cn("border-b", scrolled ? "border-console-line" : "border-transparent")
}

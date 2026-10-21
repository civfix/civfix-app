"use client"

import { ExternalLink, Link2, X } from "lucide-react"
import { useId, useRef, useState } from "react"
import type { ReactNode } from "react"
import { createPortal } from "react-dom"
import { useT } from "@civfix/ui/i18n"

import { cn } from "@/lib/utils"

import { ConsoleIconButton } from "../button"
import {
  DETAIL_TOOLBAR_ROW_CLASS,
  DETAIL_TOOLBAR_TITLE_CLASS,
  DetailToolbarLeading,
  scrollEdgeClass,
} from "../detail-toolbar"
import { useIsNarrow, useMediaQuery, CONSOLE_DRAWER_SHRINK_QUERY } from "../use-media-query"
import { Scrim } from "./scrim"
import { useEscape, useFocusTrap } from "./use-focus-trap"

export type DrawerSize = "sm" | "md" | "lg"

const DRAWER_WIDTH: Record<DrawerSize, number> = { sm: 420, md: 480, lg: 560 }

export interface DrawerProps {
  open: boolean
  onClose: () => void
  size?: DrawerSize
  title: ReactNode
  chips?: ReactNode
  headerExtra?: ReactNode
  footer?: ReactNode
  fullPageHref?: string
  onCopyLink?: () => void
  children: ReactNode
  className?: string
  /**
   * A drawer that asks for input (walk-up, invite, ticket type) holds the page behind a scrim on every width,
   * like the app's sheets; a detail drawer (an attendee, a delivery) sits beside the list it opened from.
   */
  task?: boolean
}

export function Drawer({
  open,
  onClose,
  size = "md",
  title,
  chips,
  headerExtra,
  footer,
  fullPageHref,
  onCopyLink,
  children,
  className,
  task = false,
}: DrawerProps) {
  const { t } = useT("host-common")
  const titleId = useId()
  const narrow = useIsNarrow()
  const wide = useMediaQuery(CONSOLE_DRAWER_SHRINK_QUERY)
  const panelRef = useRef<HTMLDivElement>(null)
  const [scrolled, setScrolled] = useState(false)
  // A drawer opens at the top of its content, so the scroll edge of a previous opening must not carry over.
  if (!open && scrolled) setScrolled(false)

  const modal = task || narrow || !wide

  useEscape(open, onClose)
  useFocusTrap(panelRef, open, modal)

  if (!open || typeof document === "undefined") return null

  const panel = (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal={modal || undefined}
      aria-labelledby={titleId}
      data-console-drawer
      className={cn(
        "pointer-events-auto flex flex-col bg-console-surface",
        narrow
          ? "fixed inset-0 z-console-sheet animate-in slide-in-from-bottom duration-d3 ease-out"
          : "fixed bottom-0 right-0 top-0 z-console-sheet border-l border-console-line shadow-console-3 animate-in slide-in-from-right duration-d2 ease-out",
        className,
      )}
      style={narrow ? undefined : { width: DRAWER_WIDTH[size], maxWidth: "100vw" }}
    >
      {/* On a phone the drawer is a full page, so it takes the app's detail toolbar: a cross for a task the
          person can abandon (as "Host an event" leads), a chevron for a detail pushed from a list. */}
      <header
        className={cn(
          "flex shrink-0 flex-col gap-token-2",
          narrow ? cn("pb-token-3", scrollEdgeClass(scrolled)) : "border-b border-console-line px-token-4 py-token-3",
        )}
      >
        <div className={narrow ? DETAIL_TOOLBAR_ROW_CLASS : "flex items-center gap-token-2"}>
          {narrow ? (
            <DetailToolbarLeading
              kind={task ? "close" : "back"}
              label={task ? t("action.close") : t("action.back")}
              onPress={onClose}
            />
          ) : null}
          <h2
            id={titleId}
            className={narrow ? DETAIL_TOOLBAR_TITLE_CLASS : "min-w-0 flex-1 truncate text-headline font-semibold text-console-ink"}
          >
            {title}
          </h2>
          <div className="flex shrink-0 items-center gap-token-1">
            {fullPageHref ? (
              <a
                href={fullPageHref}
                aria-label={t("action.open_full_page")}
                title={t("action.open_full_page")}
                className="inline-flex h-8 w-8 items-center justify-center rounded-sm text-console-ink-3 transition-colors duration-d1 hover:bg-console-surface-alt hover:text-console-ink focus-visible:outline-none focus-visible:shadow-console-ring"
              >
                <ExternalLink aria-hidden className="h-4 w-4" />
              </a>
            ) : null}
            {onCopyLink ? (
              <ConsoleIconButton label={t("action.copy_link")} onClick={onCopyLink}>
                <Link2 aria-hidden className="h-4 w-4" />
              </ConsoleIconButton>
            ) : null}
            {!narrow ? (
              <ConsoleIconButton label={t("action.close")} onClick={onClose}>
                <X aria-hidden className="h-4 w-4" />
              </ConsoleIconButton>
            ) : null}
          </div>
        </div>
        {chips ? <div className={cn("flex flex-wrap items-center gap-1", narrow && "px-token-4")}>{chips}</div> : null}
        {headerExtra ? <div className={narrow ? "px-token-4" : undefined}>{headerExtra}</div> : null}
      </header>
      <div
        className="relative min-h-0 flex-1 overflow-y-auto"
        onScroll={narrow ? (event) => setScrolled(event.currentTarget.scrollTop > 0) : undefined}
      >
        {children}
      </div>
      {footer ? (
        <footer className="shrink-0 border-t border-console-line bg-console-tint px-token-4 py-token-3">
          {footer}
        </footer>
      ) : null}
    </div>
  )

  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-console-sheet">
      {modal ? (
        <Scrim onDismiss={onClose} className="pointer-events-auto" />
      ) : null}
      {panel}
    </div>,
    document.body,
  )
}

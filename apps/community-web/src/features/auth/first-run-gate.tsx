"use client"

import * as React from "react"
import { space } from "@civfix/tokens"

import { FirstRunActions, FirstRunFields, Text, useFirstRunForm, useLayoutMode } from "@civfix/ui"
import { useT } from "@civfix/ui/i18n"
import { useFocusTrap } from "@/components/console/overlay/use-focus-trap"
import { useCurrentUser, useLogout } from "@/hooks/use-auth"
import { useVisualViewportShift } from "@/hooks/use-visual-viewport-shift"
import { useFirstRunRequired } from "@/hooks/use-profile-registration"
import { SESSION_ALERT_ATTR, Z_FIRST_RUN_GATE } from "@/styles/z-layers"

export function FirstRunGate() {
  const required = useFirstRunRequired()
  if (!required) return null
  return <FirstRunDialog />
}

/**
 * Make everything outside `el` inert (unfocusable, hidden from assistive tech) and return the undo.
 * aria-modal alone does not stop Tab from reaching the app behind a blocking gate. The session-alert
 * layer sits above the gate on purpose (a failed sign-out from the gate reports there), so it stays live.
 */
function inertOutside(el: HTMLElement): () => void {
  const changed: Element[] = []
  let node: HTMLElement | null = el
  while (node && node !== document.body) {
    const parent: HTMLElement | null = node.parentElement
    if (!parent) break
    for (const sibling of Array.from(parent.children)) {
      if (sibling === node || sibling.hasAttribute("inert") || sibling.hasAttribute(SESSION_ALERT_ATTR)) continue
      sibling.setAttribute("inert", "")
      changed.push(sibling)
    }
    node = parent
  }
  return () => {
    for (const sibling of changed) sibling.removeAttribute("inert")
  }
}

/**
 * The shared first-run fields in a blocking container: a full page on a phone, where a long form in a
 * sheet would scroll under the keyboard, and a dialog on desktop. Its DOM shell stays here (not the shared
 * sheet) because the gate must sit below the session-alert layer and make the app behind it inert.
 */
function FirstRunDialog() {
  const { t } = useT("first-run")
  const user = useCurrentUser()!
  const logout = useLogout()
  const form = useFirstRunForm(user)
  const compact = useLayoutMode() === "compact"
  const vvShift = useVisualViewportShift(!compact)

  const dialogRef = React.useRef<HTMLDivElement | null>(null)
  const cardRef = React.useRef<HTMLDivElement | null>(null)
  useFocusTrap(cardRef, true)
  React.useEffect(() => {
    const dialog = dialogRef.current
    return dialog ? inertOutside(dialog) : undefined
  }, [])

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="first-run-title"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: Z_FIRST_RUN_GATE,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: compact ? 0 : space["5"],
        background: compact ? "var(--bg)" : "var(--scrim)",
      }}
    >
      <div
        ref={cardRef}
        style={{
          display: "flex",
          flexDirection: "column",
          width: "100%",
          maxWidth: compact ? undefined : 440,
          height: compact ? "100%" : undefined,
          maxHeight: compact ? undefined : `calc(100dvh - ${space["10"]}px)`,
          background: compact ? "var(--bg)" : "var(--surface)",
          borderRadius: compact ? 0 : "var(--radius-xl)",
          boxShadow: compact ? undefined : "var(--shadow-2)",
          transform: vvShift ? `translateY(${vvShift}px)` : undefined,
        }}
      >
        <div style={{ padding: `${space["5"]}px ${space["4"]}px ${space["3"]}px` }}>
          <Text variant={compact ? "title1" : "title2"} nativeID="first-run-title" accessibilityRole="header">
            {t("title")}
          </Text>
        </div>
        <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: `0 ${space["4"]}px ${space["4"]}px` }}>
          <FirstRunFields form={form} />
        </div>
        <div
          style={{
            padding: `${space["3"]}px ${space["4"]}px ${space["4"]}px`,
            borderTop: compact ? "1px solid var(--separator)" : undefined,
          }}
        >
          <FirstRunActions form={form} onSignOut={() => void logout()} />
        </div>
      </div>
    </div>
  )
}

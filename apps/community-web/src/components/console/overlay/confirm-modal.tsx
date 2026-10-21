"use client"

import { useId, useRef, useState } from "react"
import type { ReactNode, RefObject } from "react"
import { createPortal } from "react-dom"
import { useT } from "@civfix/ui/i18n"

import { cn } from "@/lib/utils"

import { ConsoleButton } from "../button"
import { Scrim } from "./scrim"
import { useEscape, useFocusTrap } from "./use-focus-trap"
import { CONSOLE_INPUT_CLASSES } from "@/components/console/forms/inputs"

export type ConfirmSeverity = "neutral" | "warn" | "danger"

export interface ConfirmPayload {
  reason?: string
}

export interface ConfirmModalProps {
  open: boolean
  severity?: ConfirmSeverity
  title: string
  body?: ReactNode
  banner?: ReactNode
  scopeSummary?: ReactNode
  reasonField?: { label: string; required?: boolean; placeholder?: string }
  agreement?: { label: string }
  confirmLabel: string
  cancelLabel?: string
  busy?: boolean
  onConfirm: (payload: ConfirmPayload) => void
  onCancel: () => void
  className?: string
}

/**
 * The console's twin of the app's `ConfirmSheet` (DECISIONS "One confirm"): the question, one line of
 * consequence (a "can't be undone" banner is read as part of that line, not as a tinted box), then the way back
 * first and the act last, compact and right-aligned; a warning or a danger is a destructive act. It stays a DOM
 * dialog because the console is a DOM surface with its own focus trap.
 */
export function ConfirmModal(props: ConfirmModalProps) {
  const { open, onCancel } = props
  const panelRef = useRef<HTMLDivElement>(null)

  useEscape(open, onCancel)
  useFocusTrap(panelRef, open)

  if (!open || typeof document === "undefined") return null
  // The panel mounts per opening, so every confirmation starts with an empty reason and an
  // unticked agreement.
  return createPortal(<ConfirmPanel {...props} panelRef={panelRef} />, document.body)
}

function ConfirmPanel({
  severity = "neutral",
  title,
  body,
  banner,
  scopeSummary,
  reasonField,
  agreement,
  confirmLabel,
  cancelLabel,
  busy,
  onConfirm,
  onCancel,
  className,
  panelRef,
}: ConfirmModalProps & { panelRef: RefObject<HTMLDivElement | null> }) {
  const { t } = useT("host-common")
  const [reason, setReason] = useState("")
  const [agreed, setAgreed] = useState(false)
  const titleId = useId()
  const bannerId = useId()
  const bodyId = useId()

  const describedBy = [body ? bodyId : null, banner ? bannerId : null].filter(Boolean).join(" ")
  const confirmDisabled =
    Boolean(busy) ||
    (agreement ? !agreed : false) ||
    (reasonField?.required ? reason.trim().length === 0 : false)

  return (
    <div className="fixed inset-0 z-console-dialog flex items-end justify-center p-token-4 sm:items-center">
      <Scrim />
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={describedBy || undefined}
        className={cn(
          "relative flex max-h-[90vh] w-full max-w-md flex-col overflow-y-auto rounded-md border border-console-line bg-console-surface shadow-console-4",
          "animate-in fade-in zoom-in-95 duration-d2 ease-out",
          className,
        )}
      >
        <div className="flex flex-col gap-token-3 p-token-5">
          <h2 id={titleId} className="text-title3 font-semibold text-console-ink">
            {title}
          </h2>
          {body ? (
            <div id={bodyId} className="text-footnote text-console-ink-2">
              {body}
            </div>
          ) : null}
          {banner ? (
            <div id={bannerId} className="text-footnote text-console-ink-2">
              {banner}
            </div>
          ) : null}
          {scopeSummary ? (
            <div className="rounded-sm border border-console-line bg-console-tint p-token-3 text-footnote text-console-ink-2">
              {scopeSummary}
            </div>
          ) : null}
          {reasonField ? (
            <label className="flex flex-col gap-token-1">
              <span className="text-footnote font-semibold text-console-ink-2">
                {reasonField.label}
                {reasonField.required ? null : (
                  <span className="ml-1 font-normal text-console-ink-3">
                    ({t("form.optional")})
                  </span>
                )}
              </span>
              <textarea
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder={reasonField.placeholder}
                rows={2}
                className={cn(CONSOLE_INPUT_CLASSES, "h-auto py-token-2 leading-normal")}
              />
            </label>
          ) : null}
          {agreement ? (
            <label className="flex cursor-pointer items-start gap-token-2 rounded-sm border border-console-line bg-console-tint p-token-3">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(event) => setAgreed(event.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-console-accent"
              />
              <span className="text-footnote font-normal text-console-ink-2">
                {agreement.label}
              </span>
            </label>
          ) : null}
        </div>
        <footer className="flex items-center justify-end gap-token-2 px-token-5 pb-token-5">
          <ConsoleButton variant="outline" size="sm" onClick={onCancel}>
            {cancelLabel ?? t("action.cancel")}
          </ConsoleButton>
          <ConsoleButton
            variant={severity === "neutral" ? "primary" : "destructive"}
            size="sm"
            disabled={confirmDisabled}
            onClick={() => onConfirm({ reason: reason.trim() || undefined })}
          >
            {confirmLabel}
          </ConsoleButton>
        </footer>
      </div>
    </div>
  )
}

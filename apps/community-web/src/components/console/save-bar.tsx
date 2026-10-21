"use client"

import type { ReactNode } from "react"
import { useT } from "@civfix/ui/i18n"

import { ConsoleButton } from "@/components/console/button"

/**
 * The console's one save rule (DECISIONS "Edit containers"): a "Save changes" pinned to the bottom of the
 * page, there only while something has changed, with an optional line of why it is waiting. Every console
 * form uses it, so Save never stands idle below the fold.
 */
export function SaveBar({
  visible,
  busy,
  onSave,
  label,
  note,
  disabled = false,
}: {
  visible: boolean
  busy: boolean
  onSave: () => void
  label?: string
  note?: ReactNode
  disabled?: boolean
}) {
  const { t } = useT("host-common")
  if (!visible) return null
  return (
    <div className="sticky bottom-0 z-console-topbar -mx-token-4 flex flex-wrap items-center justify-end gap-token-3 border-t border-console-line bg-console-surface px-token-4 py-token-3 md:-mx-token-6 md:px-token-6">
      {note ? <p className="min-w-0 flex-1 text-footnote text-console-ink-2">{note}</p> : null}
      <ConsoleButton disabled={busy || disabled} onClick={onSave}>
        {busy ? t("action.saving") : (label ?? t("action.save_changes"))}
      </ConsoleButton>
    </div>
  )
}

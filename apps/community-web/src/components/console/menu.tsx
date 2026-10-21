"use client"

import { useState } from "react"
import type { ReactNode } from "react"
import { Check } from "lucide-react"
import type { LucideIcon } from "lucide-react"

import { ConsoleLink } from "@/features/host/layout/console-link"

import { Overlay } from "./overlay/overlay"
import { CONSOLE_ROOT } from "./route"

/** The app's `PopoverMenu` card width. */
const MENU_WIDTH = 220

export interface ConsoleMenuItem {
  key: string
  label: string
  icon?: LucideIcon
  /** A console route (the console's router) or a page of the app (a full page load). */
  href?: string
  onPress?: () => void
  /** The choice in force, marked with a check as the app's scope menu marks it. */
  current?: boolean
}

const ROW_CLASS =
  "flex min-h-9 w-full items-center gap-token-2 rounded-xs px-token-3 py-token-2 text-left text-body text-console-ink transition-colors duration-d1 hover:bg-console-surface-alt focus-visible:outline-none focus-visible:shadow-console-ring"

function MenuRow({ item, onDone }: { item: ConsoleMenuItem; onDone: () => void }) {
  const Glyph = item.current ? Check : item.icon
  const body = (
    <>
      {Glyph ? <Glyph aria-hidden className="h-4 w-4 shrink-0" /> : null}
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
    </>
  )
  const current = item.current ? ("true" as const) : undefined
  if (item.href === undefined) {
    return (
      <button
        type="button"
        aria-current={current}
        className={ROW_CLASS}
        onClick={() => {
          onDone()
          item.onPress?.()
        }}
      >
        {body}
      </button>
    )
  }
  return item.href.startsWith(CONSOLE_ROOT) ? (
    <ConsoleLink href={item.href} aria-current={current} className={ROW_CLASS} onClick={onDone}>
      {body}
    </ConsoleLink>
  ) : (
    <a href={item.href} aria-current={current} className={ROW_CLASS} onClick={onDone}>
      {body}
    </a>
  )
}

export interface ConsoleMenuProps {
  /** Names the panel for assistive tech. */
  label: string
  items: readonly ConsoleMenuItem[]
  align?: "start" | "end"
  /** The control that opens the menu; it gets the open state and the toggle. */
  trigger: (state: { open: boolean; toggle: () => void }) => ReactNode
}

/**
 * The app's popover menu for the console: a 220pt card of rows (16pt glyph, body label), a bottom sheet on a
 * phone. It is a dialog holding a plain list of links and buttons, not a role=menu, which would promise
 * arrow-key roving the rows do not have.
 */
export function ConsoleMenu({ label, items, align = "end", trigger }: ConsoleMenuProps) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  return (
    <Overlay
      open={open}
      onClose={close}
      align={align}
      width={MENU_WIDTH}
      label={label}
      className="p-token-1"
      trigger={trigger({ open, toggle: () => setOpen((value) => !value) })}
    >
      <ul className="flex flex-col">
        {items.map((item) => (
          <li key={item.key}>
            <MenuRow item={item} onDone={close} />
          </li>
        ))}
      </ul>
    </Overlay>
  )
}

/** A bare icon trigger on a 44pt box (the app's row ⋯); its hover takes the quiet fill of the ground it sits on. */
export const MENU_TRIGGER_ICON_CLASS =
  "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-pill text-console-ink-2 transition-colors duration-d1 hover:bg-console-quiet hover:text-console-ink focus-visible:outline-none focus-visible:shadow-console-ring"

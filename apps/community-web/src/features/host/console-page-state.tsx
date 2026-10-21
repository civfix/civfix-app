"use client"

import type { ReactNode } from "react"

import { ConsoleButton } from "@/components/console/button"
import { DetailShell } from "@/components/detail-shell"
import { PageState } from "@/components/standalone/page-state"

// The console's buttons in the app's roles: a filled primary, an outlined secondary, a bare tertiary.
const BUTTON_VARIANT = { primary: "primary", secondary: "outline", tertiary: "ghost" } as const

export interface ConsolePageAction {
  label: string
  onPress: () => void
  variant?: "primary" | "secondary" | "tertiary"
}

/**
 * A console URL that has no console to show (signed out, an event you are not on, an invite link): the
 * app's page outside the shell, so it reads like every other standalone page instead of a centred card.
 * A primary only for the obvious next step; otherwise one way out.
 */
export function ConsolePageState({
  title,
  body,
  actions,
  children,
}: {
  title: string
  body?: ReactNode
  actions: readonly ConsolePageAction[]
  children?: ReactNode
}) {
  return (
    // DetailShell's own chrome (onboarding's standalone header at integration) is the way out; no back of ours.
    <DetailShell>
      <PageState
        title={title}
        body={body}
        actions={actions.map((action) => (
          <ConsoleButton key={action.label} size="lg" variant={BUTTON_VARIANT[action.variant ?? "secondary"]} onClick={action.onPress}>
            {action.label}
          </ConsoleButton>
        ))}
      >
        {children}
      </PageState>
    </DetailShell>
  )
}

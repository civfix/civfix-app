import React from "react"
import type { EventTeamInviteIdentifierKind, OrgInviteIdentifierKind } from "@civfix/contract"
import { TextField } from "../../primitives"
import { INVITE_IDENTIFIER_MAX } from "./hostTeamModel"

export type InviteIdentifierKind = EventTeamInviteIdentifierKind | OrgInviteIdentifierKind

export interface InviteIdentifierLabels {
  kind: string
  byEmail: string
  byHandle: string
  email: string
  handle: string
}

export interface InviteIdentifierFieldsProps {
  labels: InviteIdentifierLabels
  identifierKind: InviteIdentifierKind
  identifier: string
  onPickKind: (kind: InviteIdentifierKind) => void
  onChangeIdentifier: (identifier: string) => void
  disabled: boolean
  focused: boolean
  onFocusChange: (focused: boolean) => void
}

/** Something with an @ after its first letter and a dot after that is an email; anything else is a handle. */
export function identifierKindOf(text: string): InviteIdentifierKind {
  const at = text.indexOf("@")
  return at > 0 && text.indexOf(".", at) > at ? "email" : "handle"
}

/**
 * One field for whoever is invited: a handle or an email, told apart as it is typed, instead of a
 * Handle/Email switch in front of the field.
 */
export function InviteIdentifierFields({
  labels,
  identifierKind,
  identifier,
  onPickKind,
  onChangeIdentifier,
  disabled,
  onFocusChange,
}: InviteIdentifierFieldsProps) {
  return (
    <TextField
      label={labels.kind}
      placeholder={labels.handle}
      value={identifier}
      onChangeText={(text) => {
        const next = text.slice(0, INVITE_IDENTIFIER_MAX)
        const kind = identifierKindOf(next)
        if (kind !== identifierKind) onPickKind(kind)
        onChangeIdentifier(next)
      }}
      editable={!disabled}
      maxLength={INVITE_IDENTIFIER_MAX}
      autoCapitalize="none"
      autoCorrect={false}
      keyboardType="email-address"
      onFocus={() => onFocusChange(true)}
      onBlur={() => onFocusChange(false)}
    />
  )
}

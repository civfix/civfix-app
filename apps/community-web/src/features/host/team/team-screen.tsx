"use client"

import { useState } from "react"
import { UserPlus } from "lucide-react"
import { useQueryClient } from "@tanstack/react-query"
import type { EventTeamRole } from "@civfix/contract"
import {
  INVITABLE_EVENT_TEAM_ROLES,
  SETTABLE_EVENT_MEMBER_ROLES,
  identifierKindOf,
  useHostTeam,
  useInviteEventTeamMember,
  useRevokeEventTeamInvite,
  useSetMemberRole,
  type SettableEventMemberRole,
} from "@civfix/ui/data"
import { useT } from "@civfix/ui/i18n"

import { useGate, fieldErrorsFrom } from "@/components/console/query-state"
import { EmptyState, LoadingState, StateGate } from "@/components/console/states"
import { ConsoleButton } from "@/components/console/button"
import { QRow } from "@/components/console/qrow"
import { Drawer } from "@/components/console/overlay/drawer"
import { ConfirmModal } from "@/components/console/overlay/confirm-modal"
import { useConsoleToast } from "@/components/console/overlay/toast"
import { Field } from "@/components/console/forms/field"
import { TextInput, Select } from "@/components/console/forms/inputs"
import { ChoiceList } from "@/components/console/forms/choice-list"

import { useConsoleEvent } from "../console-context"
import { useConsoleErrors } from "../error-copy"
import { useConsoleFormat } from "../format"
import { invalidateEvent } from "../console-invalidate"
import { INVITE_IDENTIFIER_MAX, normalizeInviteIdentifier } from "../org/org-invites"
import { ConsolePersonRow } from "@/components/console/person-row"

interface PendingRoleChange {
  userId: string
  name: string
  role: SettableEventMemberRole
}

export function TeamScreen() {
  const { t } = useT("host-team")
  const { t: tc } = useT("host-common")
  const { t: te } = useT("enums")
  const qc = useQueryClient()
  const toast = useConsoleToast()
  const errors = useConsoleErrors()
  const format = useConsoleFormat()
  const { eventId } = useConsoleEvent()

  const team = useHostTeam(eventId)
  const gate = useGate(team)

  const [inviteOpen, setInviteOpen] = useState(false)
  const [identifier, setIdentifier] = useState("")
  const identifierKind = identifierKindOf(identifier)
  const [role, setRole] = useState<EventTeamRole>("staff")
  const [fields, setFields] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [pendingRevoke, setPendingRevoke] = useState<string | null>(null)
  const [pendingRole, setPendingRole] = useState<PendingRoleChange | null>(null)

  const invite = useInviteEventTeamMember(eventId)
  const revoke = useRevokeEventTeamInvite(eventId)
  const setRoleFor = useSetMemberRole()

  const sendInvite = () =>
    invite.mutate(
      {
        identifierKind,
        identifier: normalizeInviteIdentifier(identifierKind, identifier),
        role,
      },
      {
        // The drawer closing and the new row under "Invited" say it was sent; no toast on top.
        onSuccess: () => {
          closeInvite()
          invalidateEvent(qc, eventId)
        },
        onError: (err) => {
          const fieldErrors = fieldErrorsFrom(err)
          setFields(fieldErrors)
          setFormError(fieldErrors.identifier ? null : errors.message(err))
        },
      },
    )

  const closeInvite = () => {
    setInviteOpen(false)
    setIdentifier("")
    setFields({})
    setFormError(null)
  }

  const revokeInvite = (inviteId: string) =>
    revoke.mutate(
      { inviteId },
      {
        onSuccess: () => {
          setPendingRevoke(null)
          invalidateEvent(qc, eventId)
        },
        onError: (err) => toast.toast({ title: errors.message(err), tone: "danger" }),
      },
    )

  const changeRole = (input: PendingRoleChange) =>
    setRoleFor.mutate(
      { id: eventId, userId: input.userId, role: input.role },
      {
        onSuccess: () => {
          setPendingRole(null)
          invalidateEvent(qc, eventId)
        },
        onError: (err) => {
          setPendingRole(null)
          toast.toast({
            title: errors.message(err, {
              CONFLICT: t("role.error_conflict"),
              FORBIDDEN: t("role.error_forbidden"),
            }),
            tone: "danger",
          })
        },
      },
    )

  return (
    <div className="flex flex-col gap-token-5">
      <section className="rounded-md bg-console-surface">
        <div className="flex flex-wrap items-center justify-between gap-token-3 border-b border-console-line px-token-4 py-token-3">
          <h2 className="text-headline font-semibold text-console-ink">
            {team.data
              ? t("members.title_count", { count: team.data.members.length })
              : t("members.title")}
          </h2>
          <ConsoleButton size="sm" onClick={() => setInviteOpen(true)}>
            <UserPlus aria-hidden className="h-4 w-4" />
            {t("invite.action")}
          </ConsoleButton>
        </div>
        <StateGate
          {...gate}
          onRetry={() => void team.refetch()}
          skeleton={<LoadingState count={4} className="p-token-4" />}
          empty={(team.data?.members.length ?? 0) === 0}
          emptyState={
            <div className="p-token-4">
              <EmptyState title={t("members.empty_title")} body={t("members.empty_body")} />
            </div>
          }
        >
          {(team.data?.members ?? []).map((member) => (
            <ConsolePersonRow
              key={member.person.id}
              className="px-token-4"
              person={member.person}
              meta={
                member.joinedAt
                  ? t("members.role_joined", {
                      role: te(`cleanupMemberRole.${member.role}`),
                      when: format.date(member.joinedAt),
                    })
                  : te(`cleanupMemberRole.${member.role}`)
              }
              trailing={
                member.canChangeRole && member.role !== "organizer" ? (
                  <Select
                    aria-label={t("role.change_a11y", { name: member.person.name })}
                    className="h-9 w-32"
                    value={member.role}
                    disabled={setRoleFor.isPending}
                    onChange={(event) =>
                      setPendingRole({
                        userId: member.person.id,
                        name: member.person.name,
                        role: event.target.value as SettableEventMemberRole,
                      })
                    }
                    options={SETTABLE_EVENT_MEMBER_ROLES.map((value) => ({
                      value,
                      label: t(`role.${value}`),
                    }))}
                  />
                ) : null
              }
            />
          ))}
        </StateGate>
      </section>

      {(team.data?.invites.length ?? 0) > 0 ? (
        <section className="rounded-md bg-console-surface">
          <h2 className="border-b border-console-line px-token-4 py-token-3 text-headline font-semibold text-console-ink">
            {t("invites.title_count", { count: team.data?.invites.length ?? 0 })}
          </h2>
          {(team.data?.invites ?? []).map((row) => (
            <QRow
              key={row.id}
              title={row.invitee?.name ?? row.maskedEmail ?? t("invites.unknown")}
              sub={`${t("invites.as_role", { role: t(`role.${row.role}`) })} · ${t("invites.sent", {
                when: format.date(row.createdAt),
              })}`}
              trailing={
                row.status === "pending" ? (
                  <ConsoleButton
                    variant="ghost"
                    size="sm"
                    onClick={() => setPendingRevoke(row.id)}
                  >
                    {t("invites.revoke")}
                  </ConsoleButton>
                ) : (
                  <span className="text-caption text-console-ink-3">
                    {t(`invites.status_${row.status}`)}
                  </span>
                )
              }
            />
          ))}
        </section>
      ) : null}

      <Drawer
        task
        open={inviteOpen}
        onClose={closeInvite}
        title={t("invite.title")}
        footer={
          <div className="flex items-center justify-end gap-token-2">
            <ConsoleButton variant="ghost" size="sm" onClick={closeInvite}>
              {tc("action.cancel")}
            </ConsoleButton>
            <ConsoleButton
              size="sm"
              disabled={identifier.trim().length === 0 || invite.isPending}
              onClick={sendInvite}
            >
              {t("invite.send")}
            </ConsoleButton>
          </div>
        }
      >
        <div className="flex flex-col gap-token-4 p-token-4">
          <Field
            label={t("invite.identifier_kind")}
            htmlFor="invite-identifier"
            error={fields.identifier}
            hint={identifierKind === "email" ? t("invite.privacy_note") : undefined}
          >
            <TextInput
              id="invite-identifier"
              value={identifier}
              maxLength={INVITE_IDENTIFIER_MAX}
              autoComplete="off"
              autoCapitalize="none"
              placeholder={t("invite.handle")}
              invalid={Boolean(fields.identifier)}
              onChange={(event) => {
                setIdentifier(event.target.value)
                setFormError(null)
              }}
            />
          </Field>
          <ChoiceList
            label={t("invite.role")}
            value={role}
            onChange={setRole}
            options={INVITABLE_EVENT_TEAM_ROLES.map((value) => ({
              value,
              label: t(`role.${value}`),
              description: t(`role.hint_${value}`),
            }))}
          />
          {formError ? (
            <p role="alert" className="text-footnote text-console-bloom-strong">
              {formError}
            </p>
          ) : null}
        </div>
      </Drawer>

      <ConfirmModal
        open={pendingRole !== null}
        severity="warn"
        title={t("role.confirm_title")}
        body={
          pendingRole
            ? t("role.confirm_body", {
                name: pendingRole.name,
                role: t(`role.${pendingRole.role}`),
              })
            : ""
        }
        confirmLabel={t("role.confirm_action")}
        busy={setRoleFor.isPending}
        onCancel={() => setPendingRole(null)}
        onConfirm={() => {
          if (pendingRole) changeRole(pendingRole)
        }}
      />

      <ConfirmModal
        open={pendingRevoke !== null}
        severity="warn"
        title={t("invites.revoke_title")}
        body={t("invites.revoke_body")}
        confirmLabel={t("invites.revoke")}
        busy={revoke.isPending}
        onCancel={() => setPendingRevoke(null)}
        onConfirm={() => {
          if (pendingRevoke) revokeInvite(pendingRevoke)
        }}
      />
    </div>
  )
}

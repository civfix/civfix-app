"use client"

import * as React from "react"
import { AcceptEventTeamInviteRequestSchema, ErrorCode, toAppError } from "@civfix/contract"
import { Button, ModalCardSheet, Text, useNavStore, useTheme } from "@civfix/ui"
import { useAcceptEventTeamInvite, useAuthState, useCleanup } from "@civfix/ui/data"
import { useT } from "@civfix/ui/i18n"

import {
  clearStashedTeamInvite,
  readStashedTeamInvite,
  stashTeamInvite,
  takeTeamInviteFromUrl,
  type EventTeamInviteLink,
} from "@/lib/team-invite"
import { useUiStore } from "@/store/ui-store"

const TERMINAL_CODES: readonly ErrorCode[] = [
  ErrorCode.NOT_FOUND,
  ErrorCode.CONFLICT,
  ErrorCode.FORBIDDEN,
  ErrorCode.VALIDATION,
]

function problemKey(code: ErrorCode): string {
  if (code === ErrorCode.NOT_FOUND) return "accept.error_invalid"
  if (code === ErrorCode.CONFLICT) return "accept.error_unavailable"
  if (code === ErrorCode.FORBIDDEN) return "accept.error_removed"
  return "accept.error_generic"
}

/**
 * A team invite link asks before it joins: joining gives the invitee host tools for someone's event (and,
 * as co-host, its guests' contact details), so the link opens a sheet naming the event with Join team and
 * Not now, instead of joining silently on page load and reporting it in a toast. Signed out, the same sheet
 * asks them to sign in first; the token waits in the session until they do.
 */
export function TeamInviteSheet() {
  const [link, setLink] = React.useState<EventTeamInviteLink | null>(null)
  const [problem, setProblem] = React.useState<{ key: string; terminal: boolean } | null>(null)
  const { isAuthenticated } = useAuthState()
  const accept = useAcceptEventTeamInvite(link?.cleanupId ?? "")
  const event = useCleanup(link?.cleanupId)
  const openAuthModal = useUiStore((s) => s.openAuthModal)
  const th = useTheme()
  const { t } = useT("host-team")

  React.useLayoutEffect(() => {
    const taken = takeTeamInviteFromUrl()
    if (taken !== null) stashTeamInvite(taken)
    const next = taken ?? readStashedTeamInvite()
    if (next !== null && !AcceptEventTeamInviteRequestSchema.safeParse({ id: next.cleanupId, token: next.token }).success) {
      clearStashedTeamInvite()
      return
    }
    setLink(next)
  }, [])

  const close = React.useCallback(() => {
    clearStashedTeamInvite()
    setLink(null)
    setProblem(null)
  }, [])

  const join = React.useCallback(() => {
    if (link === null || accept.isPending) return
    setProblem(null)
    accept
      .mutateAsync({ token: link.token })
      .then(() => {
        clearStashedTeamInvite()
        setLink(null)
        useNavStore.getState().push({ kind: "host-mode", id: link.cleanupId })
      })
      .catch((err: unknown) => {
        const code = toAppError(err).code
        const terminal = TERMINAL_CODES.includes(code)
        if (terminal) clearStashedTeamInvite()
        setProblem({ key: problemKey(code), terminal })
      })
  }, [accept, link])

  const title = event.data?.title
  return (
    <ModalCardSheet
      visible={link !== null}
      onClose={close}
      onCommit={isAuthenticated && !problem?.terminal ? join : openAuthModal}
      title={
        !isAuthenticated
          ? t("accept.signed_out_title")
          : title
            ? t("accept.title_named", { title })
            : t("accept.title")
      }
      dismissLabel={t("accept.dismiss_a11y")}
      backdropDismissDisabled={accept.isPending}
      error={problem ? t(problem.key) : null}
      actions={
        <>
          <Button variant="secondary" label={problem?.terminal ? t("accept.close") : t("accept.not_now")} onPress={close} />
          {problem?.terminal ? null : isAuthenticated ? (
            <Button label={t("accept.join")} onPress={join} loading={accept.isPending} />
          ) : (
            <Button label={t("accept.sign_in")} onPress={openAuthModal} />
          )}
        </>
      }
    >
      <Text variant="body" color={th.colors.text2}>
        {t("accept.body")}
      </Text>
    </ModalCardSheet>
  )
}

"use client"

import { useMemo, useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { AcceptOrganizationInviteRequestSchema, ErrorCode, toAppError } from "@civfix/contract"
import type { AcceptOrganizationInviteResponse } from "@civfix/contract"
import { useApi } from "@civfix/ui/data"
import { useT } from "@civfix/ui/i18n"

import { useConsoleToast } from "@/components/console/overlay/toast"

import { useConsoleNavigation } from "../console-context"
import { ConsolePageState } from "../console-page-state"
import { useConsoleErrors } from "../error-copy"
import { invalidateOrg, upsertMyOrganization } from "../console-invalidate"
import { clearStashedInviteToken, readStashedInviteToken } from "./org-invites"

const JOINED_AS_COPY: Record<AcceptOrganizationInviteResponse["role"], string> = {
  owner: "You're the owner.",
  admin: "You're an admin.",
  member: "You're a member.",
}

export interface AcceptInviteScreenProps {
  /**
   * The token the URL carried when this page mounted; null when there was none, in which case a
   * stashed one is tried instead. Read once, at mount: the router strips the token from the URL
   * right after, and the page keeps the copy it took.
   */
  token: string | null
}

type Problem = "incomplete" | "invalid" | "expired" | "wrong_email" | "other"

/**
 * The accept endpoint is the only read an invite has (the token identifies the org, DECISIONS §32),
 * so the page cannot name the organization before the host clicks - it explains what accepting
 * does, and the success toast + redirect to the org overview do the naming.
 */
export function AcceptInviteScreen({ token: routeToken }: AcceptInviteScreenProps) {
  const { t } = useT("host-org")
  const { t: tc } = useT("host-common")
  const api = useApi()
  const qc = useQueryClient()
  const toast = useConsoleToast()
  const errors = useConsoleErrors()
  const { go } = useConsoleNavigation()

  // Taken once at mount, URL first: a signed-out visit that went through an OAuth redirect comes
  // back without a URL token, and so does Back onto this page after the URL was stripped - then
  // the stash is tried, which a success or a dead token has already cleared.
  const [token] = useState(() => routeToken ?? readStashedInviteToken())
  const wellFormed = useMemo(
    () => token !== null && AcceptOrganizationInviteRequestSchema.safeParse({ token }).success,
    [token],
  )

  const [failure, setFailure] = useState<{ kind: Problem; message: string } | null>(null)
  // A missing or malformed token never reaches the API: it is the same "invalid" screen.
  const problem = failure ?? (wellFormed ? null : { kind: "incomplete" as const, message: "" })

  const accept = useMutation({
    mutationFn: () => api.acceptOrganizationInvite({ token: token ?? "" }),
    onSuccess: (result: AcceptOrganizationInviteResponse) => {
      clearStashedInviteToken()
      toast.toast({
        title: t("accept.joined", {
          name: result.organization.name,
          defaultValue: `You joined ${result.organization.name}`,
        }),
        // `role` is the seated role: an owner who accepts an invite to their own org stays owner.
        description: t(`accept.joined_as_${result.role}`, {
          defaultValue: JOINED_AS_COPY[result.role],
        }),
        tone: "success",
      })
      // Seat the org in the list before the overview mounts, so it never reads as not found.
      upsertMyOrganization(qc, { ...result.organization, myRole: result.role })
      invalidateOrg(qc, result.organization.id)
      go({ kind: "org", orgId: result.organization.id, section: "overview" })
    },
    onError: (err) => {
      const code = toAppError(err).code
      const kind: Problem =
        code === ErrorCode.NOT_FOUND
          ? "invalid"
          : code === ErrorCode.CONFLICT
            ? "expired"
            : code === ErrorCode.FORBIDDEN
              ? "wrong_email"
              : "other"
      // A dead token is dead for good; a transient failure keeps it so a retry can work.
      if (kind !== "other") clearStashedInviteToken()
      setFailure({ kind, message: kind === "other" ? errors.message(err) : "" })
    },
  })

  const retry = () => {
    setFailure(null)
    accept.mutate()
  }

  // Walking away drops the stash too: otherwise every console boot would steer back here until
  // the tab closed. The emailed link still works - it carries the token itself.
  const leave = () => {
    clearStashedInviteToken()
    go({ kind: "portfolio" })
  }

  // An invitation is a decision on a page of its own (the app's page outside the shell), the one thing on it.
  if (problem) {
    return <InviteProblem problem={problem.kind} message={problem.message} retry={problem.kind === "other" ? retry : undefined} />
  }

  return (
    <ConsolePageState
      title={t("accept.heading")}
      body={t("accept.body")}
      // The app's pair order (TeamInviteSheet): the way out first, the commitment last.
      actions={[
        { label: t("accept.not_now"), onPress: leave },
        {
          label: accept.isPending ? tc("action.loading") : t("accept.action"),
          onPress: () => accept.mutate(),
          variant: "primary",
        },
      ]}
    />
  )
}

function InviteProblem({
  problem,
  message,
  retry,
}: {
  problem: Problem
  message: string
  retry?: () => void
}) {
  const { t } = useT("host-org")
  const { t: tc } = useT("host-common")
  const copy: Record<Problem, { title: string; body: string }> = {
    incomplete: { title: t("accept.error_incomplete_title"), body: t("accept.error_incomplete_body") },
    invalid: { title: t("accept.error_invalid_title"), body: t("accept.error_invalid_body") },
    expired: { title: t("accept.error_expired_title"), body: t("accept.error_expired_body") },
    wrong_email: { title: t("accept.error_wrong_email_title"), body: t("accept.error_wrong_email_body") },
    other: { title: message || tc("state.error_title"), body: t("accept.error_other_body") },
  }
  const { title, body } = copy[problem]
  // A dead link cannot be retried into working: it offers the way back to civfix; only an unknown
  // failure offers Try again.
  return (
    <ConsolePageState
      title={title}
      body={body}
      actions={
        retry
          ? [{ label: tc("action.retry"), onPress: retry }]
          : [{ label: tc("auth.go_home"), onPress: () => window.location.assign("/") }]
      }
    />
  )
}

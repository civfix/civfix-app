"use client"

import * as React from "react"

import { UNSUBSCRIBE_TOKEN_MAX, UNSUBSCRIBE_TOKEN_MIN } from "@civfix/contract"
import { useRouter } from "next/navigation"
import { useT } from "@civfix/ui/i18n"

import { DetailShell } from "@/components/detail-shell"
import { PageButton } from "@/components/standalone/page-button"
import { PageState } from "@/components/standalone/page-state"
import { api } from "@/lib/api"
import { useIsAuthenticated } from "@/hooks/use-auth"

export function unsubscribeTokenFromSearch(search: string | null | undefined): string | null {
  const value = new URLSearchParams(search ?? "").get("t")
  if (value === null) return null
  const trimmed = value.trim()
  return trimmed.length < UNSUBSCRIBE_TOKEN_MIN || trimmed.length > UNSUBSCRIBE_TOKEN_MAX
    ? null
    : trimmed
}

type Phase = "working" | "done" | "unusable"

export function UnsubscribeView() {
  const { t } = useT("web-unsubscribe")
  const router = useRouter()
  // Notification settings sit behind sign-in, and many people unsubscribing here are guests without an
  // account, so the way to settings is offered only to someone who can open it.
  const signedIn = useIsAuthenticated()
  const [phase, setPhase] = React.useState<Phase>("working")
  const started = React.useRef(false)

  // The ref keeps this to one request under StrictMode's effect replay. There is deliberately no
  // cancel-on-cleanup: the replay's cleanup would drop the only request's answer and leave the page on
  // "Unsubscribing" forever, and a setState after unmount is a no-op.
  React.useEffect(() => {
    if (started.current) return
    started.current = true

    const token = unsubscribeTokenFromSearch(window.location.search)
    if (token === null) {
      setPhase("unusable")
      return
    }

    api
      .unsubscribeBroadcasts({ token })
      .then(() => setPhase("done"))
      .catch(() => setPhase("unusable"))
  }, [])

  // Every standalone page offers a way on: settings for someone who can open them, else the map.
  const wayOn = signedIn ? (
    <PageButton label={t("settings_action")} variant="secondary" onPress={() => router.push("/notifications/prefs")} />
  ) : (
    <PageButton label={t("map_action")} variant="secondary" onPress={() => router.push("/")} />
  )

  return (
    <DetailShell>
      {phase === "working" ? (
        <PageState title={t("working.title")} live />
      ) : phase === "done" ? (
        <PageState title={t("done.title")} body={t("done.body")} actions={wayOn} live />
      ) : (
        <PageState
          title={t("unusable.title")}
          body={t(signedIn ? "unusable.body" : "unusable.body_guest")}
          actions={wayOn}
          live
        />
      )}
    </DetailShell>
  )
}

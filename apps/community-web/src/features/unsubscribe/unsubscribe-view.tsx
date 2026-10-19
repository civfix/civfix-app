"use client"

import * as React from "react"

import { UNSUBSCRIBE_TOKEN_MAX, UNSUBSCRIBE_TOKEN_MIN } from "@civfix/contract"
import { Trans, useT } from "@civfix/ui/i18n"

import { DetailShell } from "@/components/detail-shell"
import { PageState } from "@/components/standalone/page-state"
import { api } from "@/lib/api"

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

  const settings = (
    <p className="mt-6 text-footnote text-text-2">
      <Trans
        t={t}
        i18nKey="settings_prompt"
        components={[<a key="settings" className="font-semibold text-text underline" href="/notifications/prefs" />]}
      />
    </p>
  )

  return (
    <DetailShell>
      {phase === "working" ? (
        <PageState title={t("working.title")} live />
      ) : phase === "done" ? (
        <PageState title={t("done.title")} body={t("done.body")} live>
          {settings}
        </PageState>
      ) : (
        <PageState title={t("unusable.title")} body={t("unusable.body")} live>
          {settings}
        </PageState>
      )}
    </DetailShell>
  )
}

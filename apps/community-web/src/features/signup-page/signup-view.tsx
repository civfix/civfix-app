"use client"

import * as React from "react"
import Link from "next/link"
import { ErrorCode, type EventPageBlock, type PublicEventPageDTO, toAppError } from "@civfix/contract"
import { buildIcs, eventIcsUid } from "@civfix/contract/ics"
import { Trans, useRelativeTime, useT } from "@civfix/ui/i18n"

import { PAGE_WORDMARK_SIZE, Wordmark } from "@/components/brand"
import { PageState } from "@/components/standalone/page-state"
import { api } from "@/lib/api"
import { downloadBlob } from "@/lib/download-blob"
import { BlockRouter } from "./block-router"
import { RegistrationWidget } from "./registration-widget"
import { accessCodeFromSearch, signupSlugFromPath } from "./signup-slug"
import { accentVars } from "./page-theme"
import { eventWhenLabel } from "@civfix/contract/datetime"
import { registrationWindowState } from "./registration-state"

type ViewState =
  | { readonly kind: "loading" }
  | { readonly kind: "not_found" }
  | { readonly kind: "offline" }
  | { readonly kind: "ready"; readonly page: PublicEventPageDTO }

type HeroBlockData = Extract<EventPageBlock, { kind: "hero" }>
type RegistrationBlockData = Extract<EventPageBlock, { kind: "registration" }>

export function SignupView() {
  const { t } = useT("web-signup")
  const [state, setState] = React.useState<ViewState>({ kind: "loading" })
  const [accessCode, setAccessCode] = React.useState<string | null>(null)
  const [reloadKey, setReloadKey] = React.useState(0)
  const [slug, setSlug] = React.useState<string | null>(null)

  React.useEffect(() => {
    const source = signupSlugFromPath(window.location.pathname)
    setAccessCode(accessCodeFromSearch(window.location.search))
    if (source.kind !== "slug") {
      setState({ kind: "not_found" })
      return
    }
    setSlug(source.slug)
  }, [])

  React.useEffect(() => {
    if (slug === null) return
    let cancelled = false
    setState({ kind: "loading" })
    api
      .getPublicEventPage({ slug })
      .then((page) => {
        if (!cancelled) setState({ kind: "ready", page })
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setState(toAppError(error).code === ErrorCode.NOT_FOUND ? { kind: "not_found" } : { kind: "offline" })
      })
    return () => {
      cancelled = true
    }
  }, [slug, reloadKey])

  const viewedSlug = state.kind === "ready" ? state.page.slug : null
  const accent = state.kind === "ready" ? state.page.theme.accent : null
  // The host picks the page's accent; it colours the page's actions, choices and links (signup.css).
  const accentStyle = React.useMemo(
    () => (accent ? (accentVars(accent) as React.CSSProperties) : undefined),
    [accent],
  )

  React.useEffect(() => {
    if (viewedSlug === null) return
    // Best-effort analytics for the host: a lost page-view count must never disturb the visitor.
    void api
      .recordEventPageView({ slug: viewedSlug, source: pageViewSource(document.referrer) })
      .catch(() => undefined)
  }, [viewedSlug])

  return (
    <main className="signup-page" style={accentStyle} aria-busy={state.kind === "loading" ? true : undefined}>
      <header className="signup-top">
        <Link href="/map/" aria-label={t("home_a11y")} className="signup-home">
          <Wordmark size={PAGE_WORDMARK_SIZE} />
        </Link>
      </header>
      <div className="signup-shell">
        {state.kind === "loading" ? (
          <p className="signup-loading" role="status">
            {t("state.loading_title")}
          </p>
        ) : state.kind === "not_found" ? (
          <PageState
            title={t("state.not_found_title")}
            body={t("state.not_found_body")}
            actions={
              <Link className="signup-button" data-variant="secondary" href="/cleanups/">
                {t("state.not_found_cta")}
              </Link>
            }
          />
        ) : state.kind === "offline" ? (
          <PageState
            title={t("state.offline_title")}
            body={t("state.offline_body")}
            actions={
              <button
                type="button"
                className="signup-button"
                data-variant="secondary"
                onClick={() => setReloadKey((key) => key + 1)}
              >
                {t("state.retry")}
              </button>
            }
          />
        ) : (
          <SignupDocument page={state.page} initialAccessCode={accessCode} />
        )}
      </div>
    </main>
  )
}

function SignupDocument({ page, initialAccessCode }: { page: PublicEventPageDTO; initialAccessCode: string | null }) {
  const { t } = useT("web-signup")
  const hero = page.blocks.find((block): block is HeroBlockData => block.kind === "hero") ?? null
  const registration =
    page.blocks.find((block): block is RegistrationBlockData => block.kind === "registration") ?? null
  const blocks = page.blocks.filter((block) => block.kind !== "hero" && block.kind !== "registration")

  // Two columns from a laptop up: what the event is on the left, and the form on the right, where it stays
  // in view while the visitor reads. On a phone the form comes straight after the facts, whatever order
  // the host gave the blocks.
  return (
    <div className="signup-split">
      <div className="signup-split-facts">
        <EventFacts page={page} hero={hero} />
      </div>
      <aside className="signup-split-side" id="register">
        {registration?.title ? <h2 className="signup-block-title">{registration.title}</h2> : null}
        {registration?.note ? <p className="signup-lede">{registration.note}</p> : null}
        <RegistrationWidget page={page} initialAccessCode={initialAccessCode} />
      </aside>
      <div className="signup-split-rest">
        {blocks.map((block) => (
          <BlockRouter key={block.id} block={block} page={page} initialAccessCode={initialAccessCode} />
        ))}
        <footer className="signup-foot">
          <Trans
            t={t}
            i18nKey="footer"
            components={[
              <Link key="home" href="/" />,
              <a key="terms" href="/legal/terms" />,
              <a key="privacy" href="/legal/privacy" />,
            ]}
          />
        </footer>
      </div>
    </div>
  )
}

/**
 * What a visitor from a shared link needs first, whatever blocks the host added: the event, when, where,
 * and the way to sign up. The host's hero block, when there is one, supplies the photo, a headline and a
 * subhead; it no longer decides whether the date is shown.
 */
function EventFacts({
  page,
  hero,
}: {
  page: PublicEventPageDTO
  hero: HeroBlockData | null
}) {
  const { t, i18n } = useT("web-signup")
  const image = hero?.imageUrl ?? page.coverUrl
  const { weekdays } = useRelativeTime()
  const when = eventWhenLabel(
    { scheduledAt: page.event.startsAt, endsAt: page.event.endsAt ?? null, timezone: page.event.timezone ?? null },
    { locale: i18n.language, weekdays, viewerTimeZone: browserTimeZone() },
  )
  const windowState = registrationWindowState(page, Date.now())
  const statusKey =
    windowState === "cancelled"
      ? "widget.cancelled_title"
      : windowState === "sold_out"
        ? "form.title_full"
        : windowState === "closed"
          ? "widget.closed_title"
          : windowState === "not_yet_open"
            ? "widget.not_yet_open_title"
            : null
  const address = page.event.address?.trim() || null
  const mapsHref = mapsLink(page)

  return (
    <header className="signup-facts">
      {/* eslint-disable-next-line @next/next/no-img-element -- next/image optimization is unavailable under output: "export" */}
      {image ? <img className="signup-cover" src={image} alt="" /> : null}
      {page.organization ? (
        <p className="signup-org">
          {page.organization.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- next/image optimization is unavailable under output: "export"
            <img src={page.organization.logoUrl} alt="" width={24} height={24} />
          ) : null}
          {page.organization.name}
        </p>
      ) : null}
      <h1>{hero?.headline ?? page.event.title}</h1>
      {hero?.subhead ? <p className="signup-subhead">{hero.subhead}</p> : null}
      {statusKey ? (
        <p className="signup-status" data-tone={windowState === "cancelled" ? "danger" : undefined}>
          {t(statusKey)}
        </p>
      ) : null}
      {when ? <p className="signup-when">{when}</p> : null}
      {address ? (
        <p className="signup-where">
          {address}
          {mapsHref ? (
            <>
              {" "}
              <a href={mapsHref} rel="noreferrer noopener nofollow" target="_blank">
                {t("blocks.open_in_maps")}
              </a>
            </>
          ) : null}
        </p>
      ) : null}
      <div className="signup-actions">
        <CalendarButton page={page} />
      </div>
    </header>
  )
}

export function mapsLink(page: PublicEventPageDTO): string | null {
  const hasPoint = typeof page.event.lat === "number" && typeof page.event.lng === "number"
  if (hasPoint) return `https://www.google.com/maps/search/?api=1&query=${page.event.lat},${page.event.lng}`
  const address = page.event.address?.trim()
  return address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}` : null
}

function CalendarButton({ page }: { page: PublicEventPageDTO }) {
  const { t } = useT("web-signup")
  const download = React.useCallback(() => {
    const ics = buildIcs({
      uid: eventIcsUid(page.event.id),
      title: page.event.title,
      ...(page.event.description ? { description: page.event.description } : {}),
      startsAt: page.event.startsAt,
      ...(page.event.endsAt ? { endsAt: page.event.endsAt } : {}),
      ...(page.event.timezone ? { timezone: page.event.timezone } : {}),
      ...(page.event.address ? { location: page.event.address } : {}),
      url: `${window.location.origin}/e/${encodeURIComponent(page.slug)}/`,
      status: page.event.status === "cancelled" ? "CANCELLED" : "CONFIRMED",
    })
    downloadBlob(`${page.slug}.ics`, new Blob([ics], { type: "text/calendar;charset=utf-8" }))
  }, [page])

  return (
    <button type="button" className="signup-button" data-variant="secondary" onClick={download}>
      {t("calendar")}
    </button>
  )
}

function pageViewSource(
  referrer: string | null | undefined,
): "direct" | "search" | "social" | "referral" {
  if (!referrer) return "direct"
  let host: string
  try {
    host = new URL(referrer).hostname.toLowerCase()
  } catch {
    return "direct"
  }
  if (typeof window !== "undefined" && host === window.location.hostname) return "direct"
  if (/(^|\.)(google|bing|duckduckgo|yahoo|ecosia|brave)\./.test(host)) return "search"
  if (
    /(^|\.)(facebook|instagram|x|twitter|t|linkedin|reddit|nextdoor|threads|bsky|tiktok|whatsapp)\./.test(
      host,
    )
  ) {
    return "social"
  }
  return "referral"
}

/** The visitor's zone, so the when line names the event's zone only when it differs (the app's rule). */
function browserTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone
  } catch {
    return undefined
  }
}

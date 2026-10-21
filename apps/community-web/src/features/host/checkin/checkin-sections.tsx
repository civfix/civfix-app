"use client"

import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import {
  MAX_ATTENDEE_NAME,
  MAX_PARTY_SIZE,
  type CheckinResultDTO,
  type EventCheckinCountersDTO,
  type EventRegistrationDTO,
} from "@civfix/contract"
import {
  attendeeDisplayName,
  checkableSeatIds,
  checkinResultRender,
  formatTicketCode,
  normalizeTicketCode,
  ticketCodeReady,
} from "@civfix/contract/host"
import { useApi } from "@civfix/ui/data"
import { useT } from "@civfix/ui/i18n"

import { useGate } from "@/components/console/query-state"
import { ConsoleButton } from "@/components/console/button"
import { LoadingState, StateGate } from "@/components/console/states"
import { Field } from "@/components/console/forms/field"
import { TextInput, Select } from "@/components/console/forms/inputs"
import { Drawer } from "@/components/console/overlay/drawer"
import { useConsoleToast } from "@/components/console/overlay/toast"
import { Donut, Histogram } from "@/components/console/charts"

import { useConsoleErrors } from "../error-copy"
import type { ConsoleFormatters } from "../format"
import { ConsolePersonRow } from "@/components/console/person-row"
import { checkInSeats } from "../attendees/check-in-seats"
import type { useConsoleRoster } from "../attendees/use-roster"
import {
  invalidateCheckinCounters,
  invalidateRoster,
  markRosterSeatsCheckedIn,
} from "../console-invalidate"

const WALKUP_MIN_PARTY = 1

type ResultTone = "moss" | "sky" | "sun" | "bloom"

// The web desk keeps its own palette and shows the outcome as the server sent it: a repeat scan of an
// already checked-in ticket still reads "Checked in" here.
const OUTCOME_TONE: Record<CheckinResultDTO["outcome"], ResultTone> = {
  checked_in: "moss",
  already: "sky",
  waitlisted: "sun",
  cancelled: "bloom",
  no_show: "bloom",
  wrong_event: "bloom",
  unknown_token: "bloom",
}

const PANEL_CLASS =
  "rounded-md bg-console-surface p-token-4"
const PANEL_HEADING_CLASS = "mb-token-3 text-headline font-semibold text-console-ink"

const OUTCOME_TEXT: Record<ResultTone, string> = {
  moss: "text-console-moss-strong",
  sky: "text-console-ink",
  sun: "text-console-sun-strong",
  bloom: "text-console-bloom-strong",
}

/** The answer to the last code, as a line under the form: the outcome in its tone, then who it was. */
export function ScanResultCard({ result }: { result: CheckinResultDTO }) {
  const { t } = useT("host-checkin")
  const { titleKey, bodyKey } = checkinResultRender(result.outcome, true)
  const who = [result.attendeeName, result.ticketTypeName].filter(Boolean).join(" · ")
  return (
    <div role="status" className="flex items-center gap-token-3">
      <div className="min-w-0 flex-1">
        <p className={`text-headline font-semibold ${OUTCOME_TEXT[OUTCOME_TONE[result.outcome]]}`}>{t(titleKey)}</p>
        <p className="text-footnote text-console-ink-2">{who.length > 0 ? who : t(bodyKey)}</p>
      </div>
    </div>
  )
}

/** The desk's one number, large enough to read across a table. */
export function DoorCount({ counters }: { counters: EventCheckinCountersDTO | undefined }) {
  const { t } = useT("host-checkin")
  if (!counters) return <p className="min-h-[25px]" />
  return (
    <div>
      <p className="text-title2 font-bold tabular-nums text-console-ink">
        {counters.registered === 0 && counters.checkedIn === 0
          ? t("counters.none")
          : t("counters.line", { checked: counters.checkedIn, registered: counters.registered })}
      </p>
      {counters.waitlisted > 0 ? (
        <p className="text-footnote text-console-ink-2">{t("counters.waitlist_line", { count: counters.waitlisted })}</p>
      ) : null}
    </div>
  )
}

export function ManualCheckinForm({
  eventId,
  onResult,
  onOpenWalkup,
}: {
  eventId: string
  onResult: (result: CheckinResultDTO) => void
  onOpenWalkup: () => void
}) {
  const { t } = useT("host-checkin")
  const api = useApi()
  const qc = useQueryClient()
  const errors = useConsoleErrors()
  const [code, setCode] = useState("")
  const [error, setError] = useState<string | null>(null)

  const scan = useMutation({
    mutationFn: (token: string) => api.scanEventTicket({ id: eventId, token }),
    onSuccess: (res) => {
      setError(null)
      onResult(res)
      setCode("")
      invalidateRoster(qc, eventId)
    },
    onError: (err) => setError(errors.message(err)),
  })

  return (
    <section aria-label={t("manual.title")}>
      <form
        className="flex flex-wrap items-end gap-token-3"
        onSubmit={(event) => {
          event.preventDefault()
          if (!ticketCodeReady(code)) return
          scan.mutate(normalizeTicketCode(code))
        }}
      >
        <Field label={t("manual.label")} className="min-w-[240px] max-w-[360px] flex-1">
          {({ id }) => (
            <TextInput
              id={id}
              value={code}
              autoComplete="off"
              spellCheck={false}
              inputMode="text"
              onBlur={() => setCode(formatTicketCode(code))}
              onChange={(event) => setCode(event.target.value)}
            />
          )}
        </Field>
        <ConsoleButton
          type="submit"
          disabled={scan.isPending || !ticketCodeReady(code)}
        >
          {t("manual.submit")}
        </ConsoleButton>
        <ConsoleButton variant="outline" onClick={onOpenWalkup}>
          {t("walkup.open")}
        </ConsoleButton>
      </form>
      {error ? (
        <p role="alert" className="mt-token-2 text-footnote text-danger">
          {error}
        </p>
      ) : null}
    </section>
  )
}

export function DoorRoster({
  eventId,
  roster,
  rows,
  search,
  onSearchChange,
  canCheckIn,
  onResult,
  registered,
}: {
  eventId: string
  registered: number
  roster: ReturnType<typeof useConsoleRoster>
  rows: readonly EventRegistrationDTO[]
  search: string
  onSearchChange: (value: string) => void
  canCheckIn: boolean
  onResult: (result: CheckinResultDTO) => void
}) {
  const { t } = useT("host-checkin")
  const { t: tc } = useT("host-common")
  const api = useApi()
  const qc = useQueryClient()
  const toast = useConsoleToast()
  const errors = useConsoleErrors()
  const rosterGate = useGate(roster)

  const checkInParty = useMutation({
    mutationFn: async (input: { seatIds: readonly string[]; registrationId: string }) => {
      const { done, last, firstError } = await checkInSeats(api, eventId, input.seatIds)
      if (last === null) throw firstError
      return { result: last, done, firstError, registrationId: input.registrationId }
    },
    onSuccess: ({ result, done, firstError, registrationId }) => {
      onResult(result)
      markRosterSeatsCheckedIn(qc, eventId, registrationId, done, new Date().toISOString())
      invalidateCheckinCounters(qc, eventId)
      if (firstError !== null) {
        toast.toast({ title: errors.message(firstError), tone: "danger" })
      }
    },
    onError: (err) => toast.toast({ title: errors.message(err), tone: "danger" }),
  })

  // With nobody signed up the count line above says so; an empty "Not checked in (0)" box adds nothing.
  if (registered === 0 && !rosterGate.loading && !rosterGate.error) return null

  return (
    <section
      aria-labelledby="checkin-roster"
      className="rounded-md bg-console-surface"
    >
      <div className="flex flex-wrap items-center justify-between gap-token-3 border-b border-console-line px-token-4 py-token-3">
        <h2 id="checkin-roster" className="text-footnote font-semibold text-console-ink">
          {t("roster.title_count", { count: rows.length })}
        </h2>
        <TextInput
          leadingIcon="search"
          type="search"
          className="w-56"
          aria-label={t("roster.search")}
          placeholder={t("roster.search")}
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
        />
      </div>
      <StateGate
        {...rosterGate}
        onRetry={() => void roster.refetch()}
        skeleton={<LoadingState count={6} className="p-token-4" />}
        empty={rows.length === 0}
        emptyState={
          <p className="px-token-4 py-token-4 text-footnote text-console-ink-2">
            {registered === 0
              ? t("roster.empty_none")
              : search.trim().length > 0
                ? t("roster.no_match", { query: search.trim() })
                : t("roster.empty_title")}
          </p>
        }
      >
        {rows.map((row) => {
          const seats = checkableSeatIds(row)
          const name = attendeeDisplayName(row, {
            guest: t("roster.guest"),
            deleted: t("roster.deleted"),
          })
          return (
            <ConsolePersonRow
              key={row.id}
              className="px-token-4"
              person={{
                id: row.person?.id ?? row.id,
                name,
                handle: row.person?.handle ?? null,
                avatarUrl: row.person?.avatarUrl ?? null,
                avatar: row.person?.avatar ?? null,
              }}
              meta={[row.ticketTypeName, row.kind === "guest" ? t("roster.guest") : null, row.seatCount > 1 ? t("result.party", { count: row.seatCount }) : null]
                .filter(Boolean)
                .join(" · ") || null}
              trailing={
                canCheckIn && seats.length > 0 ? (
                  <ConsoleButton
                    size="sm"
                    variant="outline"
                    disabled={checkInParty.isPending}
                    onClick={() => checkInParty.mutate({ seatIds: seats, registrationId: row.id })}
                  >
                    {t("roster.check_in")}
                  </ConsoleButton>
                ) : null
              }
            />
          )
        })}
        {roster.hasNextPage ? (
          <div className="flex justify-center p-token-3">
            <ConsoleButton
              variant="outline"
              size="sm"
              disabled={roster.isFetchingNextPage}
              onClick={() => void roster.fetchNextPage()}
            >
              {roster.isFetchingNextPage ? tc("action.loading") : tc("action.load_more")}
            </ConsoleButton>
          </div>
        ) : null}
      </StateGate>
    </section>
  )
}

export function CheckinCharts({
  counters,
  format,
}: {
  counters: EventCheckinCountersDTO | undefined
  format: ConsoleFormatters
}) {
  const { t } = useT("host-checkin")
  const arrivals = (counters?.arrivals ?? []).map((bucket) => ({
    label: format.time(bucket.at),
    count: bucket.count,
  }))
  // Each panel appears with something to draw: arrivals once there are buckets, ticket types once the event
  // has some. A panel that says "nothing yet" beside the count line adds nothing.
  const byType = counters?.byTicketType ?? []
  if (arrivals.length === 0 && byType.length === 0) return null

  return (
    <section
      aria-labelledby="checkin-arrivals"
      className="grid gap-token-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
    >
      {arrivals.length > 0 ? (
        <div className={PANEL_CLASS}>
          <h2 id="checkin-arrivals" className={PANEL_HEADING_CLASS}>
            {t("arrivals.title")}
          </h2>
          <Histogram bins={arrivals} summary={t("arrivals.a11y")} valueLabel={t("arrivals.value")} />
          <p className="mt-token-2 text-caption text-console-ink-3">{t("arrivals.buckets")}</p>
        </div>
      ) : null}
      {byType.length > 0 ? (
        <div className={PANEL_CLASS}>
          <h2 className={PANEL_HEADING_CLASS}>{t("by_type.title")}</h2>
          <Donut
            summary={t("by_type.a11y")}
            size={140}
            centerValue={format.number(counters?.checkedIn ?? 0)}
            centerLabel={t("counters.checked_in")}
            segments={byType.map((row) => ({
              id: row.ticketTypeId,
              label: row.name,
              value: row.checkedIn,
            }))}
          />
        </div>
      ) : null}
    </section>
  )
}

export function WalkupSheet({
  eventId,
  open,
  onClose,
  ticketTypes,
}: {
  eventId: string
  open: boolean
  onClose: () => void
  ticketTypes: readonly { id: string; name: string }[]
}) {
  const { t } = useT("host-checkin")
  const { t: tc } = useT("host-common")
  const api = useApi()
  const qc = useQueryClient()
  const toast = useConsoleToast()
  const errors = useConsoleErrors()
  const [name, setName] = useState("")
  const [party, setParty] = useState(WALKUP_MIN_PARTY)
  const [ticketTypeId, setTicketTypeId] = useState("")

  const walkup = useMutation({
    mutationFn: () =>
      api.createWalkupRegistration({
        id: eventId,
        name: name.trim(),
        partySize: party,
        checkInNow: true,
        ...(ticketTypeId ? { ticketTypeId } : {}),
      }),
    onSuccess: (res) => {
      if (res.outcome === "registered" || res.outcome === "replayed") {
        toast.toast({ title: t("walkup.done", { name: name.trim() }), tone: "success" })
        onClose()
        setName("")
        setParty(WALKUP_MIN_PARTY)
        setTicketTypeId("")
        invalidateRoster(qc, eventId)
      } else {
        toast.toast({ title: t(`walkup.outcome_${res.outcome}`), tone: "danger" })
      }
    },
    onError: (err) => toast.toast({ title: errors.message(err), tone: "danger" }),
  })

  return (
    // A drawer, as every other "add" in the console is (ticket type, invite), not a centred modal.
    <Drawer
      task
      open={open}
      onClose={onClose}
      title={t("walkup.title")}
      footer={
        <div className="flex items-center justify-end gap-token-2">
          <ConsoleButton variant="ghost" size="sm" onClick={onClose}>
            {tc("action.cancel")}
          </ConsoleButton>
          <ConsoleButton
            size="sm"
            disabled={name.trim().length === 0 || walkup.isPending}
            onClick={() => walkup.mutate()}
          >
            {t("walkup.submit")}
          </ConsoleButton>
        </div>
      }
    >
      <div className="flex flex-col gap-token-4 p-token-4">
        <p className="text-footnote text-console-ink-2">{t("walkup.notice")}</p>
        <Field label={t("walkup.name")}>
          {({ id }) => (
            <TextInput
              id={id}
              value={name}
              maxLength={MAX_ATTENDEE_NAME}
              onChange={(event) => setName(event.target.value)}
            />
          )}
        </Field>
        <Field label={t("walkup.party")}>
          {({ id }) => (
            <TextInput
              id={id}
              type="number"
              min={WALKUP_MIN_PARTY}
              max={MAX_PARTY_SIZE}
              value={party}
              onChange={(event) =>
                setParty(
                  Math.min(
                    MAX_PARTY_SIZE,
                    Math.max(WALKUP_MIN_PARTY, Number(event.target.value) || WALKUP_MIN_PARTY),
                  ),
                )
              }
            />
          )}
        </Field>
        {ticketTypes.length > 0 ? (
          <Field label={t("walkup.ticket_type")} optional>
            {({ id }) => (
              <Select
                id={id}
                value={ticketTypeId}
                placeholder={t("walkup.ticket_placeholder")}
                onChange={(event) => setTicketTypeId(event.target.value)}
                options={ticketTypes.map((type) => ({ value: type.id, label: type.name }))}
              />
            )}
          </Field>
        ) : null}
      </div>
    </Drawer>
  )
}

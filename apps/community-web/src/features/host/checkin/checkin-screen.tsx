"use client"

import { useMemo, useState } from "react"
import type { CheckinResultDTO } from "@civfix/contract"
import { useHostCounters, useEventTicketTypes } from "@civfix/ui/data"

import { useGate } from "@/components/console/query-state"
import { LoadingState, StateGate } from "@/components/console/states"

import { useConsoleEvent } from "../console-context"
import { useConsoleFormat } from "../format"
import { useConsoleRoster } from "../attendees/use-roster"
import {
  CheckinCharts,
  DoorCount,
  DoorRoster,
  ManualCheckinForm,
  ScanResultCard,
  WalkupSheet,
} from "./checkin-sections"

export function CheckinScreen() {
  const { eventId, event, can } = useConsoleEvent()
  const format = useConsoleFormat(event.timezone ?? undefined)

  const counters = useHostCounters(eventId)
  const countersGate = useGate(counters)
  const ticketTypes = useEventTicketTypes(eventId)

  const [search, setSearch] = useState("")
  const roster = useConsoleRoster({
    eventId,
    filter: "not_checked_in",
    sort: "name_asc",
    q: search,
    ticketTypeId: null,
  })
  const rows = useMemo(
    () => (roster.data?.pages ?? []).flatMap((page) => page.items),
    [roster.data],
  )

  const [result, setResult] = useState<CheckinResultDTO | null>(null)
  const [walkupOpen, setWalkupOpen] = useState(false)

  return (
    <div className="flex flex-col gap-token-5">
      <StateGate
        {...countersGate}
        onRetry={() => void counters.refetch()}
        skeleton={<LoadingState shape="text" count={1} />}
      >
        <DoorCount counters={counters.data} />
      </StateGate>

      <ManualCheckinForm
        eventId={eventId}
        onResult={setResult}
        onOpenWalkup={() => setWalkupOpen(true)}
      />

      {result ? <ScanResultCard result={result} onDismiss={() => setResult(null)} /> : null}

      <DoorRoster
        eventId={eventId}
        roster={roster}
        rows={rows}
        search={search}
        onSearchChange={setSearch}
        canCheckIn={can("check_in")}
        onResult={setResult}
        registered={counters.data?.registered ?? rows.length}
      />

      <CheckinCharts counters={counters.data} format={format} />

      <WalkupSheet
        eventId={eventId}
        open={walkupOpen}
        onClose={() => setWalkupOpen(false)}
        ticketTypes={ticketTypes.data ?? []}
      />
    </div>
  )
}

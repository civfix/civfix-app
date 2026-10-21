/**
 * The attendee-facing signup-slot board, the event page's primary commitment surface: one row per slot
 * (`EventSlotRow`), and the trailing pill claims, switches or releases.
 *
 * The viewer's slot is a SINGULAR resource (`PUT /cleanups/:id/slot`), so claim, switch and release are
 * all `useClaimEventSlot(cleanupId)`: `{ slotId }` claims or moves, `{ slotId: null }` releases. Claiming
 * also auto-RSVPs a non-member in the same server transaction, which is why holding a slot is what "going"
 * means here.
 *
 * Ownership comes off the server's `slot.mine`, never the roster: the roster decides who is LISTED, the
 * DTO decides which row is YOURS.
 *
 * No `Modal`, `FlatList` or inner `ScrollView`: the expansion grows the card inside the page's existing
 * scroller (the same constraint as `SlotEditor`).
 */
import React, { useCallback, useMemo, useRef, useState } from "react"
import { View, LayoutAnimation, Platform } from "react-native"
import { useQueryClient } from "@tanstack/react-query"
import type { AttendeeDTO, EventSlotDTO } from "@civfix/contract"
import { ErrorCode, appErrorCode, appErrorFields } from "@civfix/contract"
import { makeThemedStyles, useReducedMotion } from "../theme"
import { Text, TextLink } from "../typography"
import { SectionHeader, useToast } from "../primitives"
import {
  cleanupDetailFilters,
  useAuthState,
  useClaimEventSlot,
  useCleanupAttendees,
  useJoinCleanup,
  useRequireAuth,
} from "../data"
import { useT } from "../i18n"
import { claimantsBySlot, groupRosterBySlot } from "./rosterSlotGroups"
import {
  boardHasTimedSlots,
  claimSlotErrorKey,
  mySlotId,
  slotBoardSummary,
  slotDisplayOrder,
  slotRowState,
  slotViewerState,
  type SlotViewerState,
} from "./eventSlotsModel"
import { SlotRow } from "./EventSlotRow"

const NO_ATTENDEES: readonly AttendeeDTO[] = []
const NOTHING_OPEN: ReadonlySet<string> = new Set<string>()

export interface EventSlotsBlockProps {
  cleanupId: string
  slots: readonly EventSlotDTO[]
  /** Whether the viewer has joined. Drives the viewer strip, not any row's state. */
  joined: boolean
  /** DONE / cancelled event: counts only, no pills, no taps. */
  readonly?: boolean
  /** Cancelled events say so in the header already, so the board stays silent above the rows. */
  cancelled?: boolean
  /** The EVENT's IANA zone; shift windows render in it. Absent (legacy row) = the viewer's zone. */
  timeZone?: string
  /**
   * `registration` - a ticketed event commits through `RegistrationBlock`, so the board offers no second
   * primary CTA to a viewer who has not registered. `general` - the slot-less fallback: `slots` carries
   * the single synthetic row `generalSlotBoard` builds, and its pill commits through the event's
   * join/leave mutation rather than a slot claim, because that row IS membership.
   */
  mode: "claim" | "registration" | "general"
  viewer: { actsAsHost: boolean; registered: boolean }
  /** Opens the host's guest-RSVP sheet. Absent when the host cannot mint a Turnstile token. */
  onGuestRsvp?: () => void
  onViewAll: () => void
}

/**
 * One line under the heading, only when the viewer still has something to do here. Holding a slot, an
 * ended board and the host need no line: the status under the event title already says where they stand.
 */
function boardHintKey(viewerState: SlotViewerState, ticketed: boolean, registered: boolean): string | null {
  if (viewerState === "going_no_slot" && (!ticketed || registered)) return "viewer.going_no_slot"
  if (ticketed && !registered && viewerState !== "host" && viewerState !== "ended" && viewerState !== "holds") {
    return "viewer.ticketed_hint"
  }
  return null
}

export function EventSlotsBlock({
  cleanupId,
  slots,
  joined,
  readonly = false,
  timeZone,
  mode,
  viewer,
  onGuestRsvp,
  onViewAll,
}: EventSlotsBlockProps) {
  const styles = useStyles()
  const { t } = useT("event-slots")
  const qc = useQueryClient()
  const toast = useToast()
  const requireAuth = useRequireAuth()
  const claim = useClaimEventSlot(cleanupId)
  const join = useJoinCleanup(cleanupId)
  const attendees = useCleanupAttendees(cleanupId)
  const { mutate: mutateClaim } = claim
  const { mutate: mutateJoin } = join
  const { refetch: refetchAttendees } = attendees
  const { user, isAuthenticated, isPending } = useAuthState()
  const reducedMotion = useReducedMotion()
  // WHICH row is in flight, so only the tapped pill dims. It is NOT the disabled gate: the mutation is
  // shared by every row, so every row disables on `boardBusy` (see SlotRow's `busy`).
  const [pendingSlotId, setPendingSlotId] = useState<string | null>(null)
  const [open, setOpen] = useState<ReadonlySet<string>>(NOTHING_OPEN)
  const ticketed = mode === "registration"
  const general = mode === "general"
  const boardBusy = general ? join.isPending : claim.isPending
  // `boardBusy` is the value of the last render, so two taps inside one frame both read it as false.
  const inFlight = useRef(false)

  const onError = useCallback(
    (err: unknown) => {
      setPendingSlotId(null)
      const code = appErrorCode(err)
      toast.show(t(claimSlotErrorKey(code, appErrorFields(err))), { variant: "error" })
      // A 409 means the server's board moved under this tap - the last spot went, or the event ended.
      // Re-read the event under EVERY key the detail may render as (the page can be cached by refcode
      // when opened from a share link) so the counts and this block's readonly state catch up.
      if (code === ErrorCode.CONFLICT) void qc.invalidateQueries(cleanupDetailFilters(cleanupId))
    },
    [cleanupId, qc, t, toast],
  )

  const run = useCallback(
    (slotId: string | null, tappedId: string) => {
      // Belt to the disabled pills' braces: `disabled` is a render-time guard, so a tap already in the
      // gesture queue (or a host that re-fires onPress) could still re-enter here mid-flight and start a
      // second PUT of the same singular resource.
      if (boardBusy) return
      if (inFlight.current) return
      requireAuth(
        () => {
          if (inFlight.current) return
          inFlight.current = true
          const settle = () => {
            inFlight.current = false
          }
          setPendingSlotId(tappedId)
          if (general) {
            mutateJoin(slotId === null, {
              onSettled: settle,
              onSuccess: () => setPendingSlotId(null),
              onError: () => setPendingSlotId(null),
            })
            return
          }
          mutateClaim(
            { slotId },
            {
              onSettled: settle,
              // No success toast: the row itself turns into "Your slot" and the status under the title
              // names the slot, so the effect is already on screen (S36).
              onSuccess: () => setPendingSlotId(null),
              onError,
            },
          )
        },
        { next: `/cleanups/${cleanupId}` },
      )
    },
    [boardBusy, mutateClaim, cleanupId, general, mutateJoin, onError, requireAuth],
  )

  const onToggle = useCallback(
    (slotId: string) => {
      if (Platform.OS === "ios" && reducedMotion !== true) {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut)
      }
      setOpen((prev) => {
        const next = new Set(prev)
        if (next.has(slotId)) next.delete(slotId)
        else next.add(slotId)
        return next
      })
    },
    [reducedMotion],
  )

  const onRetryPeople = useCallback(() => {
    void refetchAttendees()
  }, [refetchAttendees])

  const mine = mySlotId(slots)
  const ordered = slotDisplayOrder(slots)
  const mixedBoard = boardHasTimedSlots(slots)
  const summary = slotBoardSummary(slots)

  const claimants = useMemo(() => {
    const roster = attendees.data?.attendees ?? NO_ATTENDEES
    if (general) {
      const only = slots[0]
      return only ? new Map([[only.id, [...roster]]]) : new Map<string, AttendeeDTO[]>()
    }
    return claimantsBySlot(groupRosterBySlot(roster, slots, { unassignedTitle: t("roster.unassigned") }))
  }, [attendees.data, general, slots, t])

  const viewerState = slotViewerState({
    slots,
    joined,
    actsAsHost: viewer.actsAsHost,
    readonly,
    isAuthenticated,
    authPending: isPending,
  })
  const peopleLoading = attendees.isLoading && attendees.data === undefined
  const peopleErrored = attendees.isError && attendees.data === undefined
  const showButton = !ticketed || viewer.registered || viewer.actsAsHost
  const hostLabel = t("event-members:role.host")
  const hint = boardHintKey(viewerState, ticketed, viewer.registered)
  const onlyWayIn =
    ordered.length === 1 && (viewerState === "not_going" || viewerState === "signed_out") && showButton

  return (
    <View>
      <SectionHeader
        title={t("block.heading")}
        trailing={
          <Text variant="footnote" numeric style={styles.filled} numberOfLines={1}>
            {/* Spots left, the same count the rows give: what a person choosing acts on. */}
            {summary.kind === "capped" && summary.capacity !== null && summary.capacity > 0
              ? summary.capacity > summary.claimed
                ? t("row.remaining", { count: summary.capacity - summary.claimed })
                : t("row.full")
              : summary.claimed > 0
                ? t("block.signed_up", { count: summary.claimed })
                : viewer.actsAsHost
                  ? t("block.none_signed_up_host")
                  : t("block.none_signed_up")}
          </Text>
        }
      />
      {hint ? <Text variant="footnote" style={styles.hint}>{t(hint)}</Text> : null}
      <View>
        {ordered.map((slot, index) => {
          const state = slotRowState(slot, mine, readonly)
          // A host manages the board from host tools; it offers them only their own slot back, never Sign up.
          const interactive =
            showButton && (state === "mine" || (!viewer.actsAsHost && (state === "open" || state === "switch")))
          const people = claimants.get(slot.id) ?? NO_ATTENDEES
          return (
            <SlotRow
              key={slot.id}
              slot={slot}
              state={state}
              busy={boardBusy}
              pending={pendingSlotId === slot.id}
              mixedBoard={mixedBoard}
              timeZone={timeZone}
              showButton={showButton}
              primary={onlyWayIn}
              expanded={open.has(slot.id)}
              people={people}
              peopleScope={attendees.data?.scope}
              peopleLoading={peopleLoading}
              peopleErrored={peopleErrored}
              viewerId={user?.id ?? null}
              hostLabel={hostLabel}
              divider={index < ordered.length - 1}
              onToggle={onToggle}
              onRetryPeople={onRetryPeople}
              onViewAll={onViewAll}
              {...(interactive ? { onClaim: run } : {})}
            />
          )
        })}
      </View>
      {viewerState === "signed_out" && onGuestRsvp && !ticketed ? (
        <View style={styles.guestLine}>
          <Text variant="footnote" style={styles.hint}>
            {t("viewer.guest_lead")}{" "}
          </Text>
          <TextLink variant="footnoteStrong" onPress={onGuestRsvp} accessibilityLabel={t("viewer.guest_link_a11y")}>
            {t("viewer.guest_link")}
          </TextLink>
        </View>
      ) : null}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  filled: {
    color: t.colors.text2,
  },
  hint: {
    color: t.colors.text2,
  },
  guestLine: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    marginTop: t.space["3"],
  },
}))

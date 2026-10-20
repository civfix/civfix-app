import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  Platform,
  View,
  ScrollView as RNScrollView,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native"
import type { MyEventTicketSeat } from "@civfix/contract"
import { formatTicketCode } from "@civfix/contract/host"
import { makeThemedStyles } from "../../theme"
import { Text, iconMap } from "../../typography"
import { Button, EmptyState, QrTicket, useToast } from "../../primitives"
import { calendarSaveAvailable, saveCalendarFile } from "../../primitives/calendarFile"
import { useCalendarFile } from "../../capabilities"
import { useCancelEventRegistration, useMyEventTicket } from "../../data/hooks/host"
import { useCleanup } from "../../data"
import { useEventIcs } from "../../data/eventIcs"
import { useLocale, useRelativeTime, useT, useViewerTimeZone } from "../../i18n"
import { eventWhenLabel } from "@civfix/contract/datetime"
import { useNavStore } from "../../nav"
import { useScrollHost } from "../../shell/ScrollHost"
import { AddressRow } from "../AddressRow"
import { LeaveEventSheet } from "../LeaveEventSheet"
import { HostBodyState } from "./HostBodyState"
import { ErrorCode, appErrorCode } from "@civfix/contract"
import {
  ticketPageIndex,
  ticketPageWidth,
  ticketQrSize,
  ticketAddressView,
  ticketSeatIndex,
  ticketSeatOffset,
  ticketWhen,
} from "./ticketModel"

const WEB_PAGE_SCROLL_THROTTLE_MS = 100

export function MyTicketBody({ id, seatId }: { id: string; seatId?: string }) {
  const styles = useStyles()
  const { t } = useT("host-ticket")
  const { ScrollView } = useScrollHost()
  const { locale } = useLocale()
  const { weekdays } = useRelativeTime()
  const viewerTimeZone = useViewerTimeZone()
  const toast = useToast()
  const calendarWriter = useCalendarFile()
  const pagerRef = useRef<RNScrollView | null>(null)

  const query = useMyEventTicket(id)
  const cancel = useCancelEventRegistration(id)
  const icsDocument = useEventIcs(id, { enabled: false })
  const [page, setPage] = useState(0)
  const [pagerWidth, setPagerWidth] = useState(0)
  const [errorText, setErrorText] = useState<string | null>(null)
  const [confirmingCancel, setConfirmingCancel] = useState(false)
  const seededSeat = useRef(false)
  const pageRef = useRef(0)

  const ticket = query.data ?? null
  const event = useCleanup(ticket?.cleanupId)
  const where = useMemo(
    () => (ticket ? ticketAddressView(ticket, event.data ?? null) : null),
    [ticket, event.data],
  )
  const seats = useMemo<MyEventTicketSeat[]>(() => ticket?.seats ?? [], [ticket])
  const pageWidth = ticketPageWidth(pagerWidth)
  const qrSize = ticketQrSize(pageWidth)

  const goToPage = useCallback((index: number) => {
    pageRef.current = index
    setPage(index)
  }, [])

  useEffect(() => {
    if (seats.length === 0 || pageWidth === 0) return
    if (!seededSeat.current) {
      seededSeat.current = true
      const index = ticketSeatIndex(seats, seatId)
      if (index === 0) return
      pageRef.current = index
      setPage(index)
    }
    pagerRef.current?.scrollTo({ x: ticketSeatOffset(pageRef.current, pageWidth), animated: false })
  }, [pageWidth, seatId, seats])

  const seatCount = seats.length
  const onPagerSettled = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) =>
      goToPage(
        ticketPageIndex(
          event.nativeEvent.contentOffset.x,
          ticketPageWidth(event.nativeEvent.layoutMeasurement.width),
          seatCount,
        ),
      ),
    [goToPage, seatCount],
  )
  // react-native-web never emits momentum events; its onScroll fires on a throttle and once more
  // when the scroll settles.
  const pagerSettleProps =
    Platform.OS === "web"
      ? { onScroll: onPagerSettled, scrollEventThrottle: WEB_PAGE_SCROLL_THROTTLE_MS }
      : { onMomentumScrollEnd: onPagerSettled }

  const onAddToCalendar = useCallback(async () => {
    if (!ticket) return
    const served = await icsDocument.refetch()
    if (served.isError || !served.data) {
      toast.show(t("calendar.error"), { variant: "error" })
      return
    }
    const result = await saveCalendarFile({
      filename: served.data.filename,
      ics: served.data.ics,
      writer: calendarWriter,
    })
    if (result === "unavailable") toast.show(t("calendar.unavailable"), { variant: "error" })
  }, [calendarWriter, icsDocument, t, ticket, toast])

  const onCancel = useCallback(() => {
    if (!ticket) return
    setErrorText(null)
    cancel.mutate(
      { registrationId: ticket.registrationId },
      {
        onSuccess: () => {
          setConfirmingCancel(false)
          toast.show(t("event-detail:leave.toast"), { variant: "success" })
          useNavStore.getState().back()
        },
        onError: (err) => {
          setErrorText(appErrorCode(err) === ErrorCode.CONFLICT ? t("outcome.closed") : t("error.generic"))
        },
      },
    )
  }, [cancel, t, ticket, toast])

  if (query.isLoading) {
    return <HostBodyState state="loading" t={t} />
  }

  if (query.isError || !ticket) {
    const missing = appErrorCode(query.error) === ErrorCode.NOT_FOUND
    return (
      <EmptyState
        kind={missing ? "empty" : "error"}
        variant="detail"
        icon={iconMap.QrCode}
        title={missing ? t("state.none_title") : t("state.error_title")}
        body={missing ? t("state.none_body") : t("state.error_body")}
        {...(missing
          ? { cta: { label: t("state.open_event"), onPress: () => useNavStore.getState().push({ kind: "cleanup", id }) } }
          : { onRetry: () => void query.refetch() })}
      />
    )
  }

  const waitlisted = ticket.waitlistPosition != null
  const active = seats[page] ?? seats[0] ?? null

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text variant="title2" style={styles.title} numberOfLines={3}>
          {ticket.title}
        </Text>
        <Text variant="headline" numeric style={styles.when}>
          {eventWhenLabel(
            { scheduledAt: ticket.startsAt, endsAt: ticket.endsAt ?? null, timezone: ticket.timezone ?? null },
            { locale, weekdays, viewerTimeZone },
          ) || ticketWhen(ticket, locale)}
        </Text>
        {where?.address ? (
          <AddressRow
            address={where.address}
            point={where.point}
            verified={where.verified}
            title={ticket.title}
            numberOfLines={2}
          />
        ) : null}
        {ticket.ticketTypeName || seats.length > 1 ? (
          <Text variant="footnote" numeric style={styles.meta}>
            {[ticket.ticketTypeName ?? null, seats.length > 1 ? t("mine.seats", { count: seats.length }) : null]
              .filter(Boolean)
              .join(" · ")}
          </Text>
        ) : null}
      </View>

      {waitlisted ? (
        <Text variant="body" style={styles.meta} accessibilityRole="alert">
          {t("mine.position", { position: ticket.waitlistPosition as number })}
        </Text>
      ) : seats.length === 0 ? (
        <Text variant="footnote" style={styles.muted}>{t("state.no_seats")}</Text>
      ) : (
        <>
          <RNScrollView
            ref={pagerRef}
            horizontal
            pagingEnabled={seats.length > 1}
            showsHorizontalScrollIndicator={false}
            onLayout={(event) => setPagerWidth(event.nativeEvent.layout.width)}
            {...pagerSettleProps}
            style={styles.pager}
          >
            {seats.map((seat, index) => (
              <View key={seat.id} style={[styles.page, pageWidth > 0 ? { width: pageWidth } : null]}>
                <QrTicket
                  value={seat.ticketToken}
                  size={qrSize}
                  label={t("qr.a11y", { index: index + 1, total: seats.length })}
                  code={formatTicketCode(seat.ticketToken)}
                  caption={
                    seat.checkedInAt
                      ? t("qr.checked_in")
                      : (seat.holderName ?? (seats.length > 1 ? t("qr.seat", { index: index + 1 }) : undefined))
                  }
                />
              </View>
            ))}
          </RNScrollView>
          {seats.length > 1 ? (
            <Text variant="footnote" numeric style={styles.pageIndicator}>
              {t("qr.page", { index: Math.min(page, seats.length - 1) + 1, total: seats.length })}
            </Text>
          ) : null}
          {active?.holderName ? <Text variant="headline" style={styles.holder}>{active.holderName}</Text> : null}
        </>
      )}

      {errorText ? (
        <Text variant="footnote" style={styles.error} accessibilityRole="alert">
          {errorText}
        </Text>
      ) : null}

      <View style={styles.actions}>
        {calendarSaveAvailable({ writer: calendarWriter }) ? (
          <Button
            variant="secondary"
            size="compact"
            label={t("calendar.add")}
            icon={iconMap.Calendar}
            loading={icsDocument.isFetching}
            onPress={() => void onAddToCalendar()}
          />
        ) : null}
        {ticket.canCancel ? (
          <Button
            variant="tertiary"
            danger
            label={waitlisted ? t("event-detail:leave.confirm_waitlist") : t("event-detail:actions.leave")}
            onPress={() => setConfirmingCancel(true)}
            disabled={cancel.isPending}
          />
        ) : null}
      </View>

      <LeaveEventSheet
        visible={confirmingCancel}
        kind={waitlisted ? "waitlist" : "registration"}
        spots={Math.max(1, seats.length)}
        pending={cancel.isPending}
        error={errorText}
        onConfirm={onCancel}
        onClose={() => setConfirmingCancel(false)}
      />
    </ScrollView>
  )
}

const useStyles = makeThemedStyles((t) => ({
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["2"],
    paddingBottom: t.space["10"],
    gap: t.space["4"],
  },
  header: {
    gap: t.space["1"],
  },
  when: {
    marginTop: t.space["1"],
    color: t.colors.text,
  },
  title: {
    color: t.colors.text,
  },
  meta: {
    marginTop: t.space["1"],
    color: t.colors.text2,
  },
  muted: {
    color: t.colors.text3,
  },
  pager: {
    marginHorizontal: -t.space["4"],
  },
  page: {
    alignItems: "center",
    paddingHorizontal: t.space["4"],
  },
  pageIndicator: {
    textAlign: "center",
    color: t.colors.text3,
  },
  holder: {
    textAlign: "center",
    color: t.colors.text,
  },
  actions: {
    gap: t.space["2"],
    alignItems: "flex-start",
  },
  error: {
    color: t.colors.danger,
  },
}))

import React, { useCallback, useMemo } from "react"
import { View, Pressable, StyleSheet } from "react-native"
import type { JurisdictionHours, OrgHoursDTO, VolunteerHoursEntryDTO } from "@civfix/contract"
import { eventChip } from "@civfix/contract/datetime"
import { makeThemedStyles, useTheme, focusRingProps, hitSlopToTarget, webHover } from "../../theme"
import { Text, TextLink, Icon, iconMap } from "../../typography"
import { Button, EmptyState, LIST_LEADING, SectionCard, SectionHeader } from "../../primitives"
import { DateTile } from "../../primitives/DateBadge"
import { useAuthState, useMyHours, useMyHoursEntries, usePublicHoursEntries } from "../../data"
import { useNavStore } from "../../nav"
import { useLocale, useT } from "../../i18n"
import { formatHoursDisplay } from "../formatHours"
import { ServiceHoursCertificateCard } from "./ServiceHoursCertificateCard"

const MAX_JURISDICTION_CHIPS = 3
const MAX_ORGANIZATION_CHIPS = 3
const CHIP_HEIGHT = 28
const CHIP_HIT_SLOP = hitSlopToTarget(CHIP_HEIGHT)

export interface ServiceHoursSectionProps {
  variant: "own" | "public"
  userId?: string
  totalHours?: number
}

export function ServiceHoursSection({ variant, userId, totalHours }: ServiceHoursSectionProps) {
  return variant === "own" ? (
    <OwnServiceHours totalHours={totalHours} />
  ) : (
    <PublicServiceHours userId={userId} totalHours={totalHours} />
  )
}

function OwnServiceHours({ totalHours }: { totalHours?: number }) {
  const styles = useStyles()
  const { t } = useT("volunteer-hours")
  const hoursQuery = useMyHours()
  const entriesQuery = useMyHoursEntries()

  const pages = entriesQuery.data?.pages
  const firstPage = pages?.[0]
  const total = hoursQuery.data?.hours.totalHours ?? firstPage?.totalHours ?? totalHours ?? 0
  const byJurisdiction = hoursQuery.data?.hours.byJurisdiction ?? []
  const byOrganization = hoursQuery.data?.hours.byOrganization ?? []
  const items = useMemo(() => (pages ?? []).flatMap((page) => page.items), [pages])

  const { hasNextPage: entriesHaveNext, isFetchingNextPage: entriesFetchingNext, fetchNextPage: fetchNextEntries } =
    entriesQuery
  const onLoadMore = useCallback(() => {
    if (entriesHaveNext && !entriesFetchingNext) void fetchNextEntries()
  }, [entriesHaveNext, entriesFetchingNext, fetchNextEntries])

  return (
    <>
      <HoursTotalCard total={total} byJurisdiction={byJurisdiction} byOrganization={byOrganization}>
        <VisibilityIndicator />
        <View style={styles.cardDivider} />
        <ServiceHoursCertificateCard totalHours={total} />
      </HoursTotalCard>
      <HoursLedger
        items={items}
        isLoading={entriesQuery.isLoading}
        isError={entriesQuery.isError}
        onRetry={() => void entriesQuery.refetch()}
        emptyBody={t("ledger.empty_body")}
        hasNextPage={!!entriesQuery.hasNextPage}
        isFetchingNextPage={entriesQuery.isFetchingNextPage}
        onLoadMore={onLoadMore}
      />
    </>
  )
}

function PublicServiceHours({ userId, totalHours }: { userId?: string; totalHours?: number }) {
  const styles = useStyles()
  const { t } = useT("volunteer-hours")
  const query = usePublicHoursEntries(userId)

  const pages = query.data?.pages
  const firstPage = pages?.[0]
  const items = useMemo(() => (pages ?? []).flatMap((page) => page.items), [pages])

  const { hasNextPage, isFetchingNextPage, fetchNextPage } = query
  const onLoadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  if (query.isError) {
    return (
      <EmptyState
        kind="error"
        variant="inline"
        icon={iconMap.CloudOff}
        title={t("ledger.error_title_public")}
        body={t("ledger.error_body")}
        onRetry={() => void query.refetch()}
      />
    )
  }

  if (firstPage && !firstPage.visible) {
    return <EmptyState variant="inline" icon={iconMap.Lock} title={t("ledger.hidden_public")} />
  }

  const total = firstPage?.totalHours ?? totalHours ?? 0

  const itemisationWithheld =
    !!firstPage && !query.isLoading && total > 0 && items.length === 0 && !query.hasNextPage

  return (
    <>
      <HoursTotalCard
        total={total}
        byJurisdiction={firstPage?.byJurisdiction ?? []}
        byOrganization={firstPage?.byOrganization ?? []}
      />
      {itemisationWithheld ? (
        <View style={styles.section}>
          <SectionHeader title={t("ledger.eyebrow")} />
          <EmptyState
            variant="inline"
            icon={iconMap.Lock}
            title={t("ledger.withheld_title")}
            body={t("ledger.withheld_body")}
          />
        </View>
      ) : (
        <HoursLedger
          items={items}
          isLoading={query.isLoading}
          isError={false}
          emptyBody={t("ledger.public_empty")}
          hasNextPage={!!query.hasNextPage}
          isFetchingNextPage={query.isFetchingNextPage}
          onLoadMore={onLoadMore}
        />
      )}
    </>
  )
}

/**
 * The total on a card: the number large, then where it was earned as chips (a place opens its leaderboard,
 * an organization its page). On your own profile the card also holds who can see it and the transcript.
 */
function HoursTotalCard({
  total,
  byJurisdiction,
  byOrganization,
  children,
}: {
  total: number
  byJurisdiction: readonly JurisdictionHours[]
  byOrganization: readonly OrgHoursDTO[]
  children?: React.ReactNode
}) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("volunteer-hours")
  const { locale } = useLocale()
  const places = byJurisdiction.slice(0, MAX_JURISDICTION_CHIPS)
  const orgs = byOrganization.slice(0, MAX_ORGANIZATION_CHIPS)
  const extra = byJurisdiction.length - places.length + (byOrganization.length - orgs.length)
  return (
    <SectionCard style={styles.cardSpacing}>
      <Text variant="title1" numeric accessibilityRole="header">
        {formatHoursDisplay(total, locale)}
      </Text>
      <Text variant="footnoteStrong" color={th.colors.text2}>
        {t("total.label")}
      </Text>
      {places.length > 0 || orgs.length > 0 ? (
        <View style={styles.chipRow}>
          {places.map((entry) => (
            <HoursChip
              key={entry.geoid}
              label={t("total.chip", { name: entry.name ?? entry.geoid, hours: formatHoursDisplay(entry.hours, locale) })}
              accessibilityLabel={t("total.chip_a11y", { name: entry.name ?? entry.geoid })}
              onPress={() => useNavStore.getState().push({ kind: "leaderboard", geoid: entry.geoid })}
            />
          ))}
          {orgs.map(({ organization, hours }) => (
            <HoursChip
              key={organization.id}
              label={t("total.org_chip", { name: organization.name, hours: formatHoursDisplay(hours, locale) })}
              accessibilityLabel={t("total.org_chip_a11y", { name: organization.name })}
              onPress={() => useNavStore.getState().push({ kind: "org", slug: organization.slug })}
            />
          ))}
          {extra > 0 ? (
            <View style={styles.chip}>
              <Text variant="captionStrong" color={th.colors.text2}>
                {t("total.chip_more", { count: extra })}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
      {children}
    </SectionCard>
  )
}

function HoursChip({
  label,
  accessibilityLabel,
  onPress,
}: {
  label: string
  accessibilityLabel: string
  onPress: () => void
}) {
  const styles = useStyles()
  const th = useTheme()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={CHIP_HIT_SLOP}
      {...focusRingProps}
      style={(state) => [styles.chip, webHover(state) || state.pressed ? styles.chipActive : null]}
    >
      <Text variant="captionStrong" color={th.colors.text2} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  )
}

/** Who sees the hours, in words, with the one way to change it. */
function VisibilityIndicator() {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("volunteer-hours")
  const { user } = useAuthState()
  const choice = user?.showVolunteerHours
  const state = choice === true ? "public" : choice === false ? "private" : "default"
  return (
    <View style={styles.visibility}>
      <Icon
        icon={state === "public" ? iconMap.Globe : state === "private" ? iconMap.Lock : iconMap.Users}
        size="sm"
        color={th.colors.text2}
      />
      <Text variant="footnote" color={th.colors.text2} style={styles.visibilityText}>
        {t(`visibility.${state}`)}{" "}
        <TextLink
          variant="footnoteStrong"
          onPress={() => useNavStore.getState().push({ kind: "settings-privacy" })}
          accessibilityLabel={t("visibility.a11y")}
        >
          {t("visibility.change")}
        </TextLink>
      </Text>
    </View>
  )
}

function HoursLedger({
  items,
  isLoading,
  isError,
  emptyBody,
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
  onRetry,
}: {
  items: readonly VolunteerHoursEntryDTO[]
  isLoading: boolean
  isError: boolean
  emptyBody: string
  hasNextPage: boolean
  isFetchingNextPage: boolean
  onLoadMore: () => void
  onRetry?: () => void
}) {
  const styles = useStyles()
  const { t } = useT("volunteer-hours")
  return (
    <View style={styles.section}>
      <SectionHeader title={t("ledger.eyebrow")} />
      {isError ? (
        <EmptyState
          kind="error"
          variant="inline"
          icon={iconMap.CloudOff}
          title={t("ledger.error_title")}
          body={t("ledger.error_body")}
          onRetry={onRetry}
        />
      ) : isLoading ? (
        <View>
          <LedgerRowSkeleton divider />
          <LedgerRowSkeleton divider />
          <LedgerRowSkeleton divider={false} />
        </View>
      ) : items.length === 0 ? (
        <EmptyState variant="inline" icon={iconMap.Clock} title={t("ledger.empty_title")} body={emptyBody} />
      ) : (
        <>
          <View>
            {items.map((entry, index) => (
              <LedgerRow key={entry.id} entry={entry} divider={index < items.length - 1} />
            ))}
          </View>
          {hasNextPage ? (
            <View style={styles.more}>
              <Button
                label={t("ledger.load_more")}
                accessibilityLabel={t("ledger.load_more_a11y")}
                variant="secondary"
                size="compact"
                loading={isFetchingNextPage}
                onPress={onLoadMore}
              />
            </View>
          ) : null}
        </>
      )}
    </View>
  )
}

/** Still on purpose: the ledger loads inside the profile's own scroller, under content that is already there. */
function LedgerRowSkeleton({ divider }: { divider: boolean }) {
  const styles = useStyles()
  return (
    <View style={[styles.row, divider ? styles.rowDivider : null]}>
      <View style={styles.skeletonMark} />
      <View style={styles.rowMeta}>
        <View style={[styles.skeletonLine, styles.skeletonWide]} />
        <View style={[styles.skeletonLine, styles.skeletonNarrow]} />
      </View>
    </View>
  )
}

/** A ledger line in the shared row anatomy: date mark, what it was for, where and who credited it, hours. */
function LedgerRow({ entry, divider }: { entry: VolunteerHoursEntryDTO; divider: boolean }) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("volunteer-hours")
  const { locale } = useLocale()
  const { day, month } = eventChip(entry.occurredAt, locale)

  const title =
    entry.source === "event"
      ? entry.eventTitle?.trim() || t("ledger.event_fallback")
      : entry.source === "report"
        ? t("ledger.report_row")
        : t("ledger.manual_row")

  const where = entry.jurisdictionName?.trim() || null
  const sub = entry.creditedBy
    ? where
      ? t("ledger.place_credited_by", { place: where, name: entry.creditedBy.name })
      : t("ledger.credited_by", { name: entry.creditedBy.name })
    : where

  const eventId = entry.eventId
  const reportId = entry.reportId
  const onPress = useCallback(() => {
    if (eventId) {
      useNavStore.getState().push({ kind: "cleanup", id: eventId, title })
      return
    }
    if (reportId) useNavStore.getState().push({ kind: "pin", id: reportId })
  }, [eventId, reportId, title])

  const pressable = !!eventId || !!reportId
  const hoursText = t("ledger.hours_unit", { count: entry.hours, hours: formatHoursDisplay(entry.hours, locale) })

  return (
    <Pressable
      onPress={pressable ? onPress : undefined}
      disabled={!pressable}
      accessibilityRole={pressable ? "button" : "text"}
      accessibilityLabel={t("ledger.row_a11y", {
        title,
        hours: formatHoursDisplay(entry.hours, locale),
      })}
      {...focusRingProps}
      style={(state) => [
        styles.row,
        divider ? styles.rowDivider : null,
        pressable && (webHover(state) || state.pressed) ? styles.rowActive : null,
      ]}
    >
      <DateTile day={day} month={month} />
      <View style={styles.rowMeta}>
        <Text variant="headline" numberOfLines={2}>
          {title}
        </Text>
        {sub ? (
          <Text variant="footnote" color={th.colors.text2} numberOfLines={1}>
            {sub}
          </Text>
        ) : null}
      </View>
      <Text variant="footnoteStrong" numeric numberOfLines={1} color={th.colors.actionText}>
        {hoursText}
      </Text>
    </Pressable>
  )
}

const useStyles = makeThemedStyles((t) => ({
  cardSpacing: {
    marginTop: t.space["1"],
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: t.space["2"],
    marginTop: t.space["3"],
  },
  chip: {
    height: CHIP_HEIGHT,
    maxWidth: "100%",
    justifyContent: "center",
    paddingHorizontal: t.space["3"],
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.fill,
  },
  chipActive: {
    backgroundColor: t.colors.fillPressed,
  },
  cardDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: t.colors.separator,
    marginVertical: t.space["4"],
  },
  visibility: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: t.space["2"],
    marginTop: t.space["2"],
  },
  visibilityText: {
    flex: 1,
  },
  section: {
    marginTop: t.space["6"],
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    minHeight: 64,
    paddingVertical: t.space["3"],
  },
  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.colors.separator,
  },
  rowActive: {
    backgroundColor: t.colors.fill,
  },
  rowMeta: {
    flex: 1,
    minWidth: 0,
    gap: t.space.hair,
  },
  more: {
    alignItems: "flex-start",
    paddingTop: t.space["3"],
  },
  skeletonMark: {
    width: LIST_LEADING,
    height: LIST_LEADING,
    borderRadius: t.radius.sm,
    backgroundColor: t.colors.fill,
  },
  skeletonLine: {
    height: t.space["3"],
    borderRadius: t.radius.xs,
    backgroundColor: t.colors.fill,
  },
  skeletonWide: { width: "56%" },
  skeletonNarrow: { width: "34%", marginTop: t.space["2"] },
}))

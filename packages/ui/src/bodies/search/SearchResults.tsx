import { useCallback, useEffect, useMemo, useRef } from "react"
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native"
import type { CleanupDTO, LatLng, ReportPinDTO, UserSearchResultDTO } from "@civfix/contract"
import { announce } from "../../announce"
import {
  focusRingProps,
  makeThemedStyles,
  useTheme,
  webHover,
  webTransition,
  headingLevel,
  MIN_TOUCH_TARGET,
} from "../../theme"
import { Avatar, EmptyState, SkeletonGroup, SkeletonList, SkeletonText } from "../../primitives"
import { Icon, iconMap, Text } from "../../typography"
import {
  useAuthState,
  useNearbyCleanups,
  useReportSearch,
  useUserLocation,
  useUserSearch,
  normalizeUserSearchTerm,
} from "../../data"
import { SEARCH_DEBOUNCE_MS, useDebouncedValue } from "../../data/hooks/useDebouncedValue"
import { useNavStore } from "../../nav"
import { useScrollHost } from "../../shell/ScrollHost"
import { useT } from "../../i18n"
import { reportKindLabelKey } from "../../report/categoryLabel"
import { EventListCard } from "../EventListCard"
import { ReportRowView } from "../ReportRow"
import { reportHitRowModel } from "../reportHitRowModel"
import { useListCardStyles } from "../listCard"
import { useSearchStyles } from "./searchStyles"
import {
  SEARCH_EVENT_POOL_LIMIT,
  SEARCH_RESULT_CARD_LAYOUT,
  filterEventHits,
  groupSearchResults,
  searchAnnouncement,
  searchResultRows,
  searchResultsView,
  searchSourcesSettled,
  selectSearchHits,
  type SearchResultRow,
  type SearchSourceState,
} from "./searchResultsModel"
export { SEARCH_RESULT_CARD_LAYOUT, groupSearchResults } from "./searchResultsModel"

/** The search page's own section heading ("Events in your area"), so results and discovery read as one page. */
function SectionHeader({ title, style }: { title: string; style: StyleProp<ViewStyle> }) {
  const searchStyles = useSearchStyles()
  return (
    <View style={[searchStyles.sectionHeader, style]}>
      <Text style={searchStyles.sectionTitle} accessibilityRole="header" {...headingLevel(2)}>
        {title}
      </Text>
    </View>
  )
}

function PersonHitRow({ person, divider }: { person: UserSearchResultDTO; divider: boolean }) {
  const styles = useStyles()
  const cardStyles = useListCardStyles()
  const th = useTheme()
  const { t } = useT("home-sidebar")
  return (
    <Pressable
      onPress={() =>
        useNavStore.getState().push({ kind: "person", id: person.handle ?? person.id })
      }
      accessibilityRole="button"
      accessibilityLabel={t("person.view_profile_a11y", { name: person.displayName })}
      {...focusRingProps}
      style={(state) => [
        styles.row,
        divider ? cardStyles.gap : null,
        webTransition,
        webHover(state) ? styles.rowHovered : null,
        state.pressed ? styles.pressed : null,
      ]}
    >
      <Avatar
        name={person.displayName}
        seed={person.id}
        photoUrl={person.avatarUrl ?? null}
        gradient={person.avatar ?? null}
        size={40}
      />
      <View style={styles.rowCopy}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {person.displayName}
        </Text>
        {person.handle ? (
          <Text style={styles.rowDetail} numberOfLines={1}>
            @{person.handle}
          </Text>
        ) : null}
      </View>
      <Icon icon={iconMap.ChevronRight} size={16} color={th.colors.textSubtle} />
    </Pressable>
  )
}

/**
 * An event hit is the Events tab's card without the blurb, led by the viewer's part in it. `divider` keeps
 * the card gap where the list itself spaces the cards; Discovery's groups space theirs with a flex gap.
 */
export function EventHitRow({
  cleanup,
  divider = false,
}: {
  cleanup: CleanupDTO
  divider?: boolean
}) {
  const cardStyles = useListCardStyles()
  return (
    <View style={divider ? cardStyles.gap : null}>
      <EventListCard
        cleanup={cleanup}
        dateTile="searchHit"
        showDescription={false}
        wrapTitle
        showRole
      />
    </View>
  )
}

export function ReportHitRow({
  report,
  viewer,
  divider = false,
}: {
  report: ReportPinDTO
  viewer: LatLng | null
  divider?: boolean
}) {
  const { t } = useT("home-sidebar")
  const { title, thumbUrl, distance, place } = reportHitRowModel({
    report,
    categoryLabel: t(reportKindLabelKey(report.category, report.type)),
    viewer,
  })
  return (
    <ReportRowView
      id={report.id}
      category={report.category}
      type={report.type}
      status={report.status}
      title={title}
      lat={report.lat}
      lng={report.lng}
      thumbUrl={thumbUrl}
      subtitle={place}
      distance={distance || null}
      divider={divider}
    />
  )
}

type ResultRow = SearchResultRow<CleanupDTO, ReportPinDTO, UserSearchResultDTO>

const NO_ROWS: readonly ResultRow[] = []

const rowKey = (row: ResultRow) => row.key

interface SearchHits {
  events: readonly CleanupDTO[]
  reports: readonly ReportPinDTO[]
  people: readonly UserSearchResultDTO[]
}

const NO_HITS: SearchHits = { events: [], reports: [], people: [] }

const NO_PEOPLE: readonly UserSearchResultDTO[] = []

export function SearchResults({ query: rawQuery }: { query: string }) {
  const styles = useStyles()
  const th = useTheme()
  const { FlatList } = useScrollHost()
  const { t } = useT("home-sidebar")
  const { data: location } = useUserLocation()
  const { isAuthenticated } = useAuthState()
  const cleanupsQuery = useNearbyCleanups(SEARCH_EVENT_POOL_LIMIT, location ?? null)
  const debouncedQuery = useDebouncedValue(rawQuery, SEARCH_DEBOUNCE_MS)
  const peopleSearch = useUserSearch(rawQuery)
  const reportSearch = useReportSearch({ q: debouncedQuery })
  const peopleTerm = normalizeUserSearchTerm(rawQuery)
  const queryFresh = debouncedQuery === rawQuery

  const sources: SearchSourceState[] = [
    {
      enabled: true,
      matchesQuery: true,
      fetching: cleanupsQuery.isPending,
      errored: cleanupsQuery.isError,
    },
    {
      enabled: true,
      matchesQuery: queryFresh,
      fetching: reportSearch.isLoading,
      errored: reportSearch.isError,
    },
    {
      enabled: isAuthenticated && peopleTerm.length > 0,
      matchesQuery: peopleSearch.term === peopleTerm,
      fetching: peopleSearch.isPending,
      errored: peopleSearch.isError,
    },
  ]
  const settled = searchSourcesSettled(sources)

  const eventHits = useMemo(
    () => filterEventHits(cleanupsQuery.data ?? [], rawQuery),
    [cleanupsQuery.data, rawQuery],
  )
  const reportHits = reportSearch.items
  const peopleHits = peopleSearch.data?.results ?? NO_PEOPLE
  const live = useMemo<SearchHits>(
    () => ({ events: eventHits, reports: reportHits, people: peopleHits }),
    [eventHits, reportHits, peopleHits],
  )
  const liveCount = live.events.length + live.reports.length + live.people.length
  const heldRef = useRef<SearchHits>(NO_HITS)
  const selection = selectSearchHits(live, heldRef.current, liveCount, settled)
  if (selection.record) heldRef.current = live
  const hits = selection.hits
  const showMoreReports = hits === live && reportSearch.hasNextPage

  const groups = groupSearchResults(hits, rawQuery)
  const hitCount = groups.reduce((total, group) => total + group.count, 0)
  const view = searchResultsView(sources, hitCount)
  const emptyTitle = t("search.no_matches", { query: rawQuery })

  const announcement = searchAnnouncement(view, rawQuery, hitCount)
  const announceKey = announcement?.key ?? null
  const announceMessage = announcement
    ? announcement.kind === "results"
      ? t("search.announce.results", { count: hitCount })
      : emptyTitle
    : null
  const announcedRef = useRef<string | null>(null)
  useEffect(() => {
    if (!announceKey || !announceMessage || announcedRef.current === announceKey) return
    announcedRef.current = announceKey
    announce(announceMessage)
  }, [announceKey, announceMessage])

  const onRetry = () => {
    if (peopleSearch.isError) void peopleSearch.refetch()
    if (reportSearch.isError) reportSearch.refetch()
    if (cleanupsQuery.isError) void cleanupsQuery.refetch()
  }
  const retryCta = { label: t("search.retry"), onPress: onRetry, variant: "outline" } as const

  const loadMoreReports = reportSearch.fetchNextPage
  const rows = useMemo(
    () =>
      searchResultRows(
        hits,
        {
          show: showMoreReports,
          loading: reportSearch.isFetchingNextPage,
        },
        rawQuery,
      ),
    [hits, showMoreReports, reportSearch.isFetchingNextPage, rawQuery],
  )
  const viewer = location ?? null
  const renderItem = useCallback(
    ({ item }: { item: ResultRow }) => {
      switch (item.kind) {
        case "header":
          return (
            <SectionHeader
              title={
                item.group === "events"
                  ? t("results.events")
                  : item.group === "reports"
                    ? t("results.reports")
                    : t("results.people")
              }
              style={item.first ? styles.firstHeader : styles.laterHeader}
            />
          )
        case "event":
          return <EventHitRow cleanup={item.event} divider={!item.last} />
        case "report":
          return <ReportHitRow report={item.report} viewer={viewer} divider={!item.last} />
        case "more-reports":
          return <MoreReportsPill loading={item.loading} onLoadMore={loadMoreReports} />
        case "person":
          return <PersonHitRow person={item.person} divider={!item.last} />
      }
    },
    [loadMoreReports, styles, t, viewer],
  )

  const phaseState =
    view.phase === "loading" ? (
      <View
        accessibilityRole="progressbar"
        accessibilityLabel={t("search.loading_a11y")}
        accessibilityLiveRegion="polite"
      >
        <SkeletonGroup>
          <View style={styles.skeletonHeader}>
            <SkeletonText width="22%" height={11} />
          </View>
          <SkeletonList rows={2} kind="report" style={styles.group} />
          <View style={styles.skeletonHeader}>
            <SkeletonText width="26%" height={11} />
          </View>
          <SkeletonList rows={3} kind="report" style={styles.group} />
          <View style={styles.skeletonHeader}>
            <SkeletonText width="20%" height={11} />
          </View>
          <SkeletonList rows={2} kind="person" style={styles.group} />
        </SkeletonGroup>
      </View>
    ) : view.phase === "error" ? (
      <EmptyState
        variant="inline"
        tone="neutral"
        icon={iconMap.CloudOff}
        iconColor={th.colors.textSubtle}
        title={t("search.error_title")}
        body={t("search.error")}
        cta={retryCta}
      />
    ) : view.phase === "empty" ? (
      <EmptyState
        variant="inline"
        tone="neutral"
        icon={iconMap.Search}
        iconColor={th.colors.textSubtle}
        title={emptyTitle}
        body={t("search.no_results_body")}
        cta={{
          label: t("search.clear"),
          onPress: () => useNavStore.getState().setQuery(""),
          variant: "outline",
        }}
      />
    ) : null

  return (
    <FlatList
      data={view.phase === "results" ? rows : NO_ROWS}
      keyExtractor={rowKey}
      renderItem={renderItem}
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      accessibilityState={view.phase === "results" ? { busy: !view.settled } : undefined}
      ListHeaderComponent={
        view.showErrorNotice ? (
          <EmptyState
            variant="inline"
            tone="neutral"
            icon={iconMap.CloudOff}
            iconColor={th.colors.textSubtle}
            title={t("search.partial_error_title")}
            body={t("search.error")}
            cta={retryCta}
          />
        ) : null
      }
      ListEmptyComponent={phaseState}
      ListFooterComponent={<View style={styles.bottomPad} />}
    />
  )
}

function MoreReportsPill({ loading, onLoadMore }: { loading: boolean; onLoadMore: () => void }) {
  const styles = useStyles()
  const { t } = useT("home-sidebar")
  return (
    <Pressable
      onPress={() => {
        if (!loading) onLoadMore()
      }}
      disabled={loading}
      accessibilityRole="button"
      accessibilityLabel={t("results.load_more_reports")}
      accessibilityState={{
        disabled: loading,
        busy: loading,
      }}
      {...focusRingProps}
      style={(state) => [styles.morePill, state.pressed ? styles.pressed : null]}
    >
      <Text style={styles.moreText}>
        {loading ? t("results.loading_more") : t("results.load_more_reports")}
      </Text>
    </Pressable>
  )
}

const useStyles = makeThemedStyles((t) => ({
  scroll: { flex: 1 },
  content: { paddingHorizontal: t.space["4"], paddingBottom: t.space["10"] },
  firstHeader: { marginTop: t.space["3"] },
  laterHeader: { marginTop: t.space["6"] },
  skeletonHeader: { paddingTop: t.space["3"], paddingBottom: t.space["2"] },
  group: { gap: SEARCH_RESULT_CARD_LAYOUT.gap },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    minHeight: 64,
    paddingVertical: t.space["2"] + 2,
    paddingHorizontal: t.space["3"],
    borderRadius: SEARCH_RESULT_CARD_LAYOUT.radius,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
    ...t.shadows.s1,
  },
  rowHovered: { backgroundColor: t.colors.surfaceTint, borderColor: t.colors.borderStrong },
  rowCopy: { flex: 1, minWidth: 0 },
  rowTitle: {
    fontFamily: t.fontFamily.bodyBold,
    fontSize: 14.5,
    lineHeight: 20,
    color: t.colors.text,
  },
  rowDetail: {
    marginTop: 2,
    fontFamily: t.fontFamily.bodyRegular,
    fontSize: 12.5,
    lineHeight: 17,
    color: t.colors.textMuted,
  },
  pressed: { opacity: 0.65 },
  morePill: {
    alignSelf: "center",
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: "center",
    marginTop: t.space["2"],
    paddingHorizontal: t.space["4"],
    borderRadius: t.radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
  },
  moreText: {
    color: t.colors.textMuted,
    fontFamily: t.fontFamily.bodyBold,
    fontSize: t.fontSize["13"],
    lineHeight: 18,
  },
  bottomPad: { height: t.space["8"] },
}))

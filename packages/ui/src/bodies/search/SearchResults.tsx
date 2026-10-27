import React, { useCallback, useEffect, useMemo, useRef } from "react"
import { View } from "react-native"
import type { CleanupDTO, LatLng, ReportPinDTO, UserSearchResultDTO } from "@civfix/contract"
import { announce } from "../../announce"
import { makeThemedStyles, useTheme } from "../../theme"
import {
  Button,
  EmptyState,
  PersonRow,
  PersonRowSkeleton,
  SkeletonGroup,
  SkeletonList,
} from "../../primitives"
import { Icon, iconMap } from "../../typography"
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
import { EventRowView, useEventRole } from "../EventRow"
import { ReportRowView } from "../ReportRow"
import { reportHitRowModel } from "../reportHitRowModel"
import { reportKindLabelKey } from "../../report/categoryLabel"
import { useListCardStyles } from "../listCard"
import { SearchSectionHeader } from "./SearchSectionHeader"
import {
  SEARCH_EVENT_POOL_LIMIT,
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
export { groupSearchResults } from "./searchResultsModel"

function PersonHitRow({ person, divider }: { person: UserSearchResultDTO; divider?: boolean }) {
  const { t } = useT("home-sidebar")
  const styles = useStyles()
  const th = useTheme()
  const card = useListCardStyles()
  return (
    <View style={[card.card, styles.personCard, divider ? card.gap : null]}>
      <PersonRow
        divider={false}
        person={{ id: person.id, name: person.displayName, handle: person.handle, avatarUrl: person.avatarUrl, avatar: person.avatar }}
        onPress={() => useNavStore.getState().push({ kind: "person", id: person.handle ?? person.id })}
        accessibilityLabel={t("person.view_profile_a11y", { name: person.displayName })}
        trailing={<Icon icon={iconMap.ChevronRight} size="sm" color={th.colors.text3} />}
      />
    </View>
  )
}

export { useEventRole }

export function EventHitRow({ cleanup, divider }: { cleanup: CleanupDTO; divider?: boolean }) {
  const role = useEventRole(cleanup)
  return <EventRowView event={cleanup} role={role} showDescription={false} divider={divider} />
}

export function ReportHitRow({
  report,
  viewer,
  divider,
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
            <SearchSectionHeader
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
          return (
            <View style={styles.more}>
              <Button
                label={item.loading ? t("results.loading_more") : t("results.load_more_reports")}
                variant="secondary"
                size="compact"
                loading={item.loading}
                onPress={() => void loadMoreReports()}
              />
            </View>
          )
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
        style={styles.firstHeader}
      >
        <SkeletonGroup>
          <SkeletonList rows={3} kind="report" />
          <PersonRowSkeleton />
          <PersonRowSkeleton divider={false} />
        </SkeletonGroup>
      </View>
    ) : view.phase === "error" ? (
      // A failed search reads under the field like a no-match (DECISIONS "Empty-state placement").
      <EmptyState
        kind="error"
        variant="inline"
        title={t("search.error_title")}
        body={t("search.error")}
        onRetry={onRetry}
      />
    ) : view.phase === "empty" ? (
      <EmptyState
        kind="filtered"
        variant="inline"
        title={emptyTitle}
        body={t("search.no_results_body")}
        cta={{ label: t("search.clear"), onPress: () => useNavStore.getState().setQuery("") }}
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
            kind="error"
            variant="inline"
            icon={iconMap.CloudOff}
            title={t("search.partial_error_title")}
            body={t("search.error")}
            onRetry={onRetry}
          />
        ) : null
      }
      ListEmptyComponent={phaseState}
      ListFooterComponent={<View style={styles.bottomPad} />}
    />
  )
}

const useStyles = makeThemedStyles((t) => ({
  scroll: { flex: 1 },
  content: { paddingHorizontal: t.space["4"], paddingBottom: t.space["10"] },
  firstHeader: { marginTop: t.space["3"] },
  laterHeader: { marginTop: t.space["6"] },
  personCard: { paddingHorizontal: 0, paddingVertical: 0, overflow: "hidden" },
  more: { alignItems: "flex-start", paddingVertical: t.space["3"] },
  bottomPad: { height: t.space["8"] },
}))

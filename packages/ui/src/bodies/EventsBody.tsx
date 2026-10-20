import React, { useCallback, useMemo, useState } from "react"
import { View } from "react-native"
import { haversineMeters } from "@civfix/contract"
import type { CleanupDTO } from "@civfix/contract"
import { makeThemedStyles, useLayoutMode } from "../theme"
import { Text, iconMap } from "../typography"
import { ListBodyEmpty, ListSearchField, SectionHeader, useListBodyStyles } from "../primitives"
import { useCleanups, useAttendingCleanups, useUserLocation, useAuthState } from "../data"
import { useNavStore } from "../nav"
import { useScrollHost } from "../shell/ScrollHost"
import { useT } from "../i18n"
import { HeaderProfileButton } from "./HeaderProfileButton"
import { HEADER_CONTROL_SIZE } from "../primitives/headerControls"
import { EventRowView, useEventRole } from "./EventRow"
import { eventsListSections, type EventsListRow } from "./eventsListModel"

function EventsListRowView({ row, distanceMeters }: { row: Extract<EventsListRow, { kind: "event" }>; distanceMeters: number | null }) {
  const role = useEventRole(row.cleanup)
  return (
    <EventRowView
      event={row.cleanup}
      role={row.section === "yours" ? role : null}
      showGoing={row.section !== "yours"}
      distanceMeters={row.section === "yours" ? null : distanceMeters}
      divider={!row.last}
    />
  )
}

export function EventsBody() {
  const styles = useStyles()
  const listStyles = useListBodyStyles()
  const { t } = useT("event-list")
  const { FlatList } = useScrollHost()
  const query = useCleanups("upcoming")
  const all = useMemo(() => query.data ?? [], [query.data])
  const { isAuthenticated } = useAuthState()
  const attendingQuery = useAttendingCleanups()
  const location = useUserLocation().data ?? null
  const now = useMemo(() => new Date(), [])
  const atViewRoot = useNavStore((s) => s.stack.length === 0)
  const [search, setSearch] = useState("")
  const q = search.trim().toLowerCase()

  const metersFrom = useCallback(
    (c: CleanupDTO) => (location ? (c.dist ?? haversineMeters(location, { lat: c.lat, lng: c.lng })) : null),
    [location],
  )

  const rows = useMemo(
    () =>
      eventsListSections({
        upcoming: all,
        yours: isAuthenticated ? (attendingQuery.data ?? []) : [],
        query: q,
        metersFrom,
        now,
        titles: { yours: t("section.yours"), near: t("section.near"), upcoming: t("section.upcoming") },
        located: location !== null,
      }),
    [all, attendingQuery.data, isAuthenticated, q, metersFrom, now, t, location],
  )

  const renderItem = useCallback(
    ({ item }: { item: EventsListRow }) =>
      item.kind === "header" ? (
        <SectionHeader title={item.title} style={item.first ? null : styles.sectionGap} />
      ) : (
        <EventsListRowView row={item} distanceMeters={metersFrom(item.cleanup)} />
      ),
    [metersFrom, styles],
  )

  const phase = query.isLoading ? "loading" : query.isError ? "error" : q ? "noMatch" : "empty"

  return (
    <FlatList
      data={rows}
      keyExtractor={(row: EventsListRow) => row.key}
      style={listStyles.list}
      contentContainerStyle={rows.length === 0 && phase !== "noMatch" ? listStyles.listEmpty : listStyles.listContent}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <EventsHeader
          query={search}
          onChangeQuery={setSearch}
          showSearch={all.length > 0}
          showTitle={atViewRoot}
        />
      }
      renderItem={renderItem}
      ListEmptyComponent={
        <ListBodyEmpty
          phase={phase}
          skeleton="event"
          skeletonRows={5}
          noMatchPlacement="inline"
          onRetry={() => void query.refetch()}
          copy={{
            error: { title: t("empty.error.title"), body: t("empty.error.body") },
            noMatch: {
              title: t("empty.search.title", { query: search.trim() }),
              body: t("empty.search.body"),
              cta: { label: t("empty.search.clear"), onPress: () => setSearch("") },
            },
            empty: {
              icon: iconMap.Calendar,
              title: t("empty.none.title"),
              body: t("empty.none.body"),
              cta: isAuthenticated
                ? { label: t("empty.none.host"), onPress: () => useNavStore.getState().push({ kind: "create-cleanup" }) }
                : undefined,
            },
          }}
        />
      }
    />
  )
}

function EventsHeader({
  query,
  onChangeQuery,
  showSearch,
  showTitle,
}: {
  query: string
  onChangeQuery: (q: string) => void
  showSearch: boolean
  showTitle: boolean
}) {
  const styles = useStyles()
  const { t } = useT("event-list")
  const { t: tNav } = useT("nav")
  const expanded = useLayoutMode() === "expanded"
  return (
    <View style={styles.header}>
      {showTitle ? (
        <View style={[styles.rootTitleRow, expanded ? styles.rootTitleRowExpanded : null]}>
          <Text variant="title1" accessibilityRole="header" style={styles.rootTitle}>
            {tNav("title.cleanups")}
          </Text>
          <HeaderProfileButton />
        </View>
      ) : null}
      {showSearch ? (
        <ListSearchField
          value={query}
          onChangeText={onChangeQuery}
          placeholder={t("search.placeholder")}
          a11yLabel={t("search.a11y")}
          clearA11yLabel={t("search.clear_a11y")}
        />
      ) : null}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  header: {
    marginBottom: t.space["4"],
  },
  rootTitle: {
    flex: 1,
  },
  rootTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: HEADER_CONTROL_SIZE,
    marginTop: t.space["2"],
    marginBottom: t.space["1"],
  },
  // Feed and Messages start their title one 8pt step down on the phone and 16 in the expanded card;
  // Events is a tab beside them, so its title sits on the same line.
  rootTitleRowExpanded: {
    marginTop: t.space["4"],
  },
  sectionGap: {
    marginTop: t.space["6"],
  },
}))

import { useCallback, useMemo, useState } from "react"
import { View } from "react-native"
import { haversineMeters } from "@civfix/contract"
import type { CleanupDTO } from "@civfix/contract"
import { makeThemedStyles, MIN_TOUCH_TARGET, space, useLayoutMode, useTheme } from "../theme"
import { Text, iconMap } from "../typography"
import { EmptyState, ListSearchField, useListBodyStyles } from "../primitives"
import { useCleanups, useAttendingCleanups, useUserLocation, useAuthState } from "../data"
import { useNavStore } from "../nav"
import { useScrollHost } from "../shell/ScrollHost"
import { tabRootTitleStyle } from "../shell/detailHeader"
import { useT } from "../i18n"
import { pushCleanup } from "../nav/verbs"
import { eventBlendScore } from "./eventBlendScore"
import { EventListCard, EventListCardSkeleton } from "./EventListCard"

type Row =
  | { kind: "header"; key: string; title: string; topGap: number }
  | { kind: "event"; key: string; cleanup: CleanupDTO; topGap: number }

const HEADER_TO_CARD = space["2"]
const CARD_GAP = space["3"] + 2
const SECTION_GAP = space["4"]

export function EventsBody() {
  const styles = useStyles()
  const listStyles = useListBodyStyles()
  const th = useTheme()
  const { t } = useT("event-list")
  const { FlatList } = useScrollHost()
  const query = useCleanups("upcoming")
  const all = useMemo(() => query.data ?? [], [query.data])
  const { isAuthenticated } = useAuthState()
  const attendingQuery = useAttendingCleanups()
  const location = useUserLocation().data ?? null
  const now = useMemo(() => new Date(), [])
  const layout = useLayoutMode()
  const atViewRoot = useNavStore((s) => s.stack.length === 0)
  const [search, setSearch] = useState("")
  const q = search.trim().toLowerCase()
  const matchesSearch = useCallback(
    (c: CleanupDTO) =>
      !q ||
      c.title.toLowerCase().includes(q) ||
      (c.address ?? "").toLowerCase().includes(q) ||
      (c.description ?? "").toLowerCase().includes(q),
    [q],
  )
  const events = useMemo(() => all.filter(matchesSearch), [all, matchesSearch])

  const rows = useMemo<Row[]>(() => {
    const attending = (isAuthenticated ? (attendingQuery.data ?? []) : []).filter(matchesSearch)
    const attendingIds = new Set(attending.map((c) => c.id))

    const inYourArea = events
      .filter((c) => !attendingIds.has(c.id))
      .map((c) => {
        const meters = location
          ? (c.dist ?? haversineMeters(location, { lat: c.lat, lng: c.lng }))
          : null
        return { c, score: eventBlendScore(meters, c.scheduledAt, now) }
      })
      .sort((a, b) => a.score - b.score)
      .map((x) => x.c)

    const out: Row[] = []
    if (attending.length) {
      out.push({ kind: "header", key: "h-attending", title: t("section.attending"), topGap: 0 })
      attending.forEach((c, i) =>
        out.push({
          kind: "event",
          key: `a-${c.id}`,
          cleanup: c,
          topGap: i === 0 ? HEADER_TO_CARD : CARD_GAP,
        }),
      )
    }
    if (inYourArea.length) {
      out.push({
        kind: "header",
        key: "h-area",
        title: t("section.inYourArea"),
        topGap: out.length ? SECTION_GAP : 0,
      })
      inYourArea.forEach((c, i) =>
        out.push({
          kind: "event",
          key: `e-${c.id}`,
          cleanup: c,
          topGap: i === 0 ? HEADER_TO_CARD : CARD_GAP,
        }),
      )
    }
    return out
  }, [events, attendingQuery.data, isAuthenticated, matchesSearch, location, now, t])

  const onOpenEvent = useCallback((cleanup: CleanupDTO) => {
    pushCleanup(cleanup)
  }, [])

  const renderItem = useCallback(
    ({ item }: { item: Row }) =>
      item.kind === "header" ? (
        <Text style={[styles.sectionHeader, { marginTop: item.topGap }]}>{item.title}</Text>
      ) : (
        <View style={{ marginTop: item.topGap }}>
          <EventListCard cleanup={item.cleanup} onPress={onOpenEvent} />
        </View>
      ),
    [onOpenEvent, styles],
  )

  return (
    <FlatList
      data={rows}
      keyExtractor={(row: Row) => row.key}
      style={listStyles.list}
      contentContainerStyle={rows.length === 0 ? listStyles.listEmpty : listStyles.listContent}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <EventsHeader
          query={search}
          onChangeQuery={setSearch}
          showSearch={layout === "expanded" && all.length > 0}
          showTitle={layout === "expanded" && atViewRoot}
        />
      }
      renderItem={renderItem}
      ListEmptyComponent={
        query.isLoading ? (
          <View style={styles.skelList}>
            <EventListCardSkeleton />
            <EventListCardSkeleton />
          </View>
        ) : query.isError ? (
          <EmptyState
            icon={iconMap.CloudOff}
            tone="neutral"
            iconColor={th.colors.textSubtle}
            title={t("empty.error.title")}
            body={t("empty.error.body")}
          />
        ) : q ? (
          <EmptyState
            icon={iconMap.Search}
            title={t("empty.search.title")}
            body={t("empty.search.body", { query: search.trim() })}
          />
        ) : (
          <EmptyState
            icon={iconMap.Leaf}
            tone="moss"
            title={t("empty.none.title")}
            body={t("empty.none.body")}
          />
        )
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
  return (
    <View>
      {showTitle ? (
        <View style={styles.rootTitleRow}>
          <Text accessibilityRole="header" style={styles.rootTitle}>
            {tNav("title.cleanups")}
          </Text>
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
  rootTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: MIN_TOUCH_TARGET,
    marginTop: 14,
    marginBottom: t.space["1"],
  },
  rootTitle: tabRootTitleStyle(t),

  sectionHeader: {
    fontFamily: t.fontFamily.bodyBold,
    fontSize: t.fontSize["13"],
    color: t.colors.textSubtle,
  },

  skelList: {
    alignSelf: "stretch",
    gap: CARD_GAP,
  },
}))

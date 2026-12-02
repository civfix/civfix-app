import { useCallback, useEffect, useMemo, useState } from "react"
import { View, ActivityIndicator } from "react-native"
import type { ReportDTO } from "@civfix/contract"
import { makeThemedStyles, useTheme, useLayoutMode, headingLevel } from "../theme"
import { Text, iconMap } from "../typography"
import {
  ListBodyEmpty,
  ListSearchField,
  SignInPrompt,
  useListBodyStyles,
  useListEndReached,
} from "../primitives"
import { useMyReports, useAuthState, useRequireAuth } from "../data"
import { useNavStore } from "../nav"
import { useScrollHost } from "../shell/ScrollHost"
import { idKeyExtractor } from "../primitives/listKeys"
import { reportKindLabelKey } from "../report/categoryLabel"
import { DetailBodyHeader } from "./DetailBodyHeader"
import { ReportRowView } from "./ReportRow"
import { useListTimeAgo } from "./useListTimeAgo"
import { openReportFlow } from "./composerCreateFlow"
import {
  myReportsEntries,
  myReportsLoad,
  myReportsShown,
  reportThumbUrl,
  type MyReportsLoad,
  type ReportListEntry,
} from "./reportsListModel"
import { useT } from "../i18n"

const LIST_SKELETON_ROWS = 7

export function ReportsBody() {
  const styles = useStyles()
  const listStyles = useListBodyStyles()
  const th = useTheme()
  const { FlatList } = useScrollHost()
  const { t } = useT("report-list")
  const { isAuthenticated, isPending } = useAuthState()
  const requireAuth = useRequireAuth()
  const query = useMyReports()
  const layout = useLayoutMode()
  const atViewRoot = useNavStore((s) => s.stack.length === 0)
  const [search, setSearch] = useState("")
  const q = search.trim().toLowerCase()

  const all = useMemo(() => query.data?.pages.flatMap((p) => p.items) ?? [], [query.data?.pages])
  const filtering = q.length > 0

  const { hasNextPage, isFetchingNextPage, fetchNextPage } = query
  const pagesLoaded = query.data?.pages.length ?? 0
  const load = myReportsLoad({
    pagesLoaded,
    hasNextPage,
    fetchNextPageFailed: query.isFetchNextPageError,
  })
  // Once the list has stopped short it stays a plain list: a page the reader then scrolls in, or a retry
  // that succeeds, must not reshuffle rows under them into groups.
  const [stoppedShort, setStoppedShort] = useState(false)
  if (load === "capped" && !stoppedShort) setStoppedShort(true)
  if (pagesLoaded === 0 && stoppedShort) setStoppedShort(false)
  const shape: MyReportsLoad = stoppedShort ? "capped" : load
  const [lastComplete, setLastComplete] = useState<readonly ReportDTO[] | null>(null)
  if (shape === "complete" && pagesLoaded > 0 && lastComplete !== all) setLastComplete(all)
  if (pagesLoaded === 0 && lastComplete !== null) setLastComplete(null)
  const shown = myReportsShown({ load: shape, reports: all, lastComplete })
  const fetching = query.isFetching
  useEffect(() => {
    if (shape === "loading" && !fetching) void fetchNextPage()
  }, [shape, fetching, fetchNextPage])

  const kindLabel = useCallback((r: ReportDTO) => t(reportKindLabelKey(r.category, r.type)), [t])
  const entries = useMemo(
    () => myReportsEntries({ reports: shown.reports, load: shown.load, query: q, kindLabel }),
    [shown.reports, shown.load, q, kindLabel],
  )
  const onEndReached = useListEndReached(query, filtering)
  const showSearch = layout === "expanded" && all.length > 0
  const partialSearch =
    filtering && shape === "capped" && (hasNextPage || query.isFetchNextPageError)

  const timeAgo = useListTimeAgo()
  const renderItem = useCallback(
    ({ item }: { item: ReportListEntry }) => {
      if (item.kind === "header") {
        return (
          <Text
            variant="label"
            accessibilityRole="header"
            {...headingLevel(2)}
            style={styles.groupHeader}
          >
            {t(`groups.${item.group}`, { count: item.count })}
          </Text>
        )
      }
      const report = item.report
      return (
        <ReportRowView
          id={report.id}
          category={report.category}
          type={report.type}
          status={report.status}
          title={report.title?.trim() || t(reportKindLabelKey(report.category, report.type))}
          lat={report.lat}
          lng={report.lng}
          thumbUrl={reportThumbUrl(report)}
          subtitle={report.addr ?? null}
          when={timeAgo(report.createdAt)}
          frame="row"
        />
      )
    },
    [styles.groupHeader, t, timeAgo],
  )

  const signedOut = !isAuthenticated && !isPending
  const listLoading = isPending || query.isLoading || shown.load === "loading"
  // A failed list outranks a filter miss: "no match" over reports that never loaded would be a false answer.
  const phase = listLoading ? "loading" : query.isError ? "error" : q ? "noMatch" : "empty"

  const list = (
    <FlatList
      data={signedOut ? [] : entries}
      keyExtractor={idKeyExtractor}
      style={listStyles.list}
      contentContainerStyle={
        signedOut || entries.length === 0 ? listStyles.listEmpty : listStyles.listContent
      }
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.4}
      ListHeaderComponent={
        showSearch ? (
          <ListSearchField
            value={search}
            onChangeText={setSearch}
            placeholder={t("search.placeholder")}
            a11yLabel={t("search.a11y")}
            clearA11yLabel={t("search.clear_a11y")}
          />
        ) : null
      }
      renderItem={renderItem}
      ListEmptyComponent={
        signedOut ? (
          <SignInPrompt
            icon={iconMap.MapPin}
            variant="detail"
            title={t("signin.title")}
            body={t("signin.body")}
            onSignIn={() => requireAuth(() => {}, { next: "/reports" })}
          />
        ) : (
          <ListBodyEmpty
            phase={phase}
            skeleton="report"
            skeletonRows={LIST_SKELETON_ROWS}
            onRetry={() => void query.refetch()}
            copy={{
              noMatch: {
                title: t("empty.no_match.title"),
                body: t("empty.no_match.body", { query: search.trim() }),
                cta: { label: t("search.clear"), onPress: () => setSearch(""), variant: "outline" },
              },
              error: { title: t("error.title"), body: t("error.body") },
              empty: {
                icon: iconMap.MapPin,
                title: t("empty.none.title"),
                body: t("empty.none.body"),
                cta: { label: t("empty.none.cta"), onPress: openReportFlow },
              },
            }}
          />
        )
      }
      ListFooterComponent={
        shape === "capped" && entries.length > 0 && isFetchingNextPage ? (
          <View style={listStyles.footer}>
            <ActivityIndicator size="small" color={th.colors.textSubtle} />
          </View>
        ) : partialSearch ? (
          <Text variant="caption" color={th.colors.textSubtle} style={styles.partialHint}>
            {t("search.partial", { count: all.length })}
          </Text>
        ) : null
      }
    />
  )
  // Pushed from the profile, the shell's own detail header already names this list and leads back.
  if (!atViewRoot) return list
  return (
    <View style={styles.fill}>
      <ReportsHeader />
      {list}
    </View>
  )
}

/**
 * Your reports is not a tab: opened on its own (a /reports link) it still reads as a page of the profile,
 * with a way back to it, never as a root place with nowhere to go.
 */
function ReportsHeader() {
  const { t } = useT("report-list")
  const layout = useLayoutMode()
  return (
    <DetailBodyHeader
      title={t("section_title")}
      onBack={() => useNavStore.getState().navigateTo({ kind: "profile" }, layout)}
      backLabel={t("back_to_profile")}
      compactTitle="heading"
    />
  )
}

const useStyles = makeThemedStyles((t) => ({
  fill: {
    flex: 1,
  },
  groupHeader: {
    fontFamily: t.fontFamily.bodyRegular,
    color: t.colors.textMuted,
    paddingTop: t.space["5"],
    paddingBottom: t.space["1"],
  },
  partialHint: {
    textAlign: "center",
    paddingVertical: t.space["4"],
  },
}))

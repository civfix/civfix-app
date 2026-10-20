import { useCallback, useEffect, useMemo, useState } from "react"
import { View, ActivityIndicator } from "react-native"
import type { ReportDTO } from "@civfix/contract"
import { makeThemedStyles, useTheme, useLayoutMode, headingLevel, MIN_TOUCH_TARGET } from "../theme"
import { Text, iconMap } from "../typography"
import {
  ListBodyEmpty,
  SectionHeader,
  ListSearchField,
  SignInPrompt,
  useListBodyStyles,
  useListEndReached,
} from "../primitives"
import { useMyReports, useAuthState, useRequireAuth } from "../data"
import { useNavStore } from "../nav"
import { useScrollHost } from "../shell/ScrollHost"
import { tabRootTitleStyle } from "../shell/detailHeader"
import { ScreenHeader } from "../shell/ScreenHeader"
import { idKeyExtractor } from "../primitives/listKeys"
import { ReportRowView } from "./ReportRow"
import { useListTimeAgo } from "./useListTimeAgo"
import {
  groupReportsByState,
  matchesReportQuery,
  reportThumbUrl,
  searchBackfill,
  type ReportListEntry,
} from "./reportsListModel"
import { useT } from "../i18n"
import { reportKindLabelKey } from "../report/categoryLabel"
import { openReportFlow } from "./composerCreateFlow"

const LIST_SKELETON_ROWS = 7
const SEARCH_SKELETON_ROWS = 3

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

  const all = useMemo(
    () => query.data?.pages.flatMap((p) => p.items) ?? [],
    [query.data?.pages],
  )
  const filtering = q.length > 0
  const reports = useMemo(
    () =>
      !filtering
        ? all
        : all.filter((r) => matchesReportQuery(r, t(reportKindLabelKey(r.category, r.type)), q)),
    [all, filtering, q, t],
  )

  const { hasNextPage, isFetchingNextPage, fetchNextPage } = query
  const backfill = searchBackfill({
    filtering,
    pagesLoaded: query.data?.pages.length ?? 0,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPageFailed: query.isFetchNextPageError,
  })
  useEffect(() => {
    if (backfill === "fetch") void fetchNextPage()
  }, [backfill, fetchNextPage])
  const onEndReached = useListEndReached(query, filtering)
  const showSearch = layout === "expanded" && all.length > 0
  // Pushed from the profile, the shell's own detail header already names this list.
  const showTitle = atViewRoot

  const timeAgo = useListTimeAgo()
  const entries = useMemo(() => groupReportsByState(reports), [reports])
  const renderItem = useCallback(
    ({ item }: { item: ReportListEntry }) => {
      if (item.kind === "header") {
        return (
          <SectionHeader
            title={t(`groups.${item.group}`, { count: item.count })}
            style={styles.groupHeader}
          />
        )
      }
      const report: ReportDTO = item.report
      return (
        <ReportRowView
          id={report.id}
          category={report.category}
          type={report.type}
          status={item.showStatus ? report.status : null}
          title={report.title?.trim() || t(reportKindLabelKey(report.category, report.type))}
          lat={report.lat}
          lng={report.lng}
          thumbUrl={reportThumbUrl(report)}
          subtitle={report.addr ?? null}
          when={timeAgo(report.createdAt)}
        />
      )
    },
    [t, timeAgo, styles.groupHeader],
  )

  const signedOut = !isAuthenticated && !isPending
  const listLoading = isPending || query.isLoading
  const searchLoading = !!q && (backfill === "fetch" || backfill === "busy")
  const phase =
    listLoading || searchLoading ? "loading" : query.isError ? "error" : q ? "noMatch" : "empty"

  return (
    <FlatList
      data={signedOut ? [] : entries}
      keyExtractor={idKeyExtractor}
      style={listStyles.list}
      contentContainerStyle={
        signedOut || reports.length === 0 ? listStyles.listEmpty : listStyles.listContent
      }
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.4}
      ListHeaderComponent={
        <>
          {showTitle ? <ReportsHeader compact={layout === "compact"} /> : null}
          {showSearch ? (
            <ListSearchField
              value={search}
              onChangeText={setSearch}
              placeholder={t("search.placeholder")}
              a11yLabel={t("search.a11y")}
              clearA11yLabel={t("search.clear_a11y")}
            />
          ) : null}
        </>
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
            skeletonRows={listLoading ? LIST_SKELETON_ROWS : SEARCH_SKELETON_ROWS}
            onRetry={() => void query.refetch()}
            copy={{
              noMatch: {
                title: t("empty.no_match.title"),
                body: t("empty.no_match.body"),
                cta: { label: t("search.clear"), onPress: () => setSearch("") },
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
        reports.length > 0 && isFetchingNextPage ? (
          <View style={listStyles.footer}>
            <ActivityIndicator size="small" color={th.colors.text3} />
          </View>
        ) : backfill === "partial" ? (
          <Text variant="caption" color={th.colors.text3} style={styles.partialHint}>
            {t("search.partial", { count: all.length })}
          </Text>
        ) : null
      }
    />
  )
}

/**
 * Your reports is not a tab: on a phone it opens from the profile, so it reads as a pushed page with a way
 * back to the profile, never as a root place with nowhere to go.
 */
function ReportsHeader({ compact }: { compact: boolean }) {
  const styles = useStyles()
  const { t } = useT("report-list")
  if (compact) {
    return (
      <ScreenHeader
        title={t("section_title")}
        onBack={() => useNavStore.getState().navigateTo({ kind: "profile" }, "compact")}
        backLabel={t("back_to_profile")}
      />
    )
  }
  return (
    <View style={styles.titleRow}>
      <Text variant="title1" style={styles.title} accessibilityRole="header" {...headingLevel(1)}>
        {t("section_title")}
      </Text>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  groupHeader: {
    marginTop: t.space["5"],
  },
  partialHint: {
    textAlign: "center",
    paddingVertical: t.space["4"],
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: MIN_TOUCH_TARGET,
    marginTop: t.space["4"],
    marginBottom: t.space["1"],
  },
  title: tabRootTitleStyle(t),
}))

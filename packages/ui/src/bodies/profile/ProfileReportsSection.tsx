import React from "react"
import { Pressable, View } from "react-native"
import type { ReportDTO } from "@civfix/contract"
import { focusRingProps, makeThemedStyles, useTheme, webCursor, webHover, webTransition, MIN_TOUCH_TARGET } from "../../theme"
import { Icon, Text, iconMap } from "../../typography"
import { EmptyState, SectionHeader, SkeletonList } from "../../primitives"
import { useT } from "../../i18n"
import { ReportRowView } from "../ReportRow"
import { reportThumbUrl } from "../reportsListModel"
import { useListTimeAgo } from "../useListTimeAgo"

export interface ProfileReports {
  items: ReportDTO[]
  isLoading: boolean
  isError: boolean
  onOpen: (report: ReportDTO) => void
  onSeeAll: () => void
  onRetry?: () => void
}

function ProfileReportRow({ report, onPress, divider }: { report: ReportDTO; onPress: () => void; divider: boolean }) {
  const { t } = useT("profile-view")
  const timeAgo = useListTimeAgo()
  const title = report.title?.trim() || report.description?.trim() || t("reports.row_untitled")
  return (
    <ReportRowView
      id={report.id}
      category={report.category}
      type={report.type}
      status={report.status}
      title={title}
      thumbUrl={reportThumbUrl(report)}
      subtitle={report.addr?.trim() || t("reports.row_location_pending")}
      when={timeAgo(report.createdAt)}
      divider={divider}
      onPress={onPress}
    />
  )
}

export function ProfileReportsSection({
  reports,
  totalCount,
}: {
  reports: ProfileReports
  totalCount: number
}) {
  const { t } = useT("profile-view")
  return (
    <View>
      <SectionHeader title={t("reports.section")} />
      <ProfileReportsBody reports={reports} totalCount={totalCount} />
    </View>
  )
}

function ProfileReportsBody({ reports, totalCount }: { reports: ProfileReports; totalCount: number }) {
  const { t } = useT("profile-view")
  if (reports.isLoading) return <SkeletonList rows={3} kind="report" />
  if (reports.isError) {
    return <EmptyState kind="error" variant="inline" icon={iconMap.CloudOff} title={t("reports.error")} onRetry={reports.onRetry} />
  }
  if (reports.items.length === 0) {
    return <EmptyState variant="inline" icon={iconMap.MapPin} title={t("reports.empty")} body={t("reports.empty_body")} />
  }
  return (
    <View>
      {reports.items.map((report, index) => (
        <ProfileReportRow
          key={report.id}
          report={report}
          divider={index < reports.items.length - 1}
          onPress={() => reports.onOpen(report)}
        />
      ))}
      {totalCount > reports.items.length ? (
        <SeeAllReports count={totalCount} onPress={reports.onSeeAll} />
      ) : null}
    </View>
  )
}

function SeeAllReports({ count, onPress }: { count: number; onPress: () => void }) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("profile-view")
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t("reports.see_all_a11y")}
      {...focusRingProps}
      style={(state) => [
        styles.seeAll,
        webTransition,
        webCursor(),
        webHover(state) || state.pressed ? styles.seeAllActive : null,
      ]}
    >
      <Text variant="footnoteStrong" color={th.colors.actionText}>
        {t("reports.see_all", { count })}
      </Text>
      <Icon icon={iconMap.ChevronRight} size="sm" color={th.colors.actionText} />
    </Pressable>
  )
}

const useStyles = makeThemedStyles((t) => ({
  seeAll: {
    minHeight: MIN_TOUCH_TARGET,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: t.space["1"],
    borderRadius: t.radius.sm,
  },
  seeAllActive: {
    opacity: 0.7,
  },
}))

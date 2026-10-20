import React from "react"
import { View } from "react-native"
import type { ReportDTO } from "@civfix/contract"
import { makeThemedStyles } from "../../theme"
import { iconMap } from "../../typography"
import { Button, EmptyState, SkeletonList } from "../../primitives"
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
  const styles = useStyles()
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
        <View style={styles.seeAll}>
          <Button
            label={t("reports.see_all", { count: totalCount })}
            variant="secondary"
            size="compact"
            onPress={reports.onSeeAll}
          />
        </View>
      ) : null}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  seeAll: {
    alignItems: "flex-start",
    paddingTop: t.space["3"],
  },
}))

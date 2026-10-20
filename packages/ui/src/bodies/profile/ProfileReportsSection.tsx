import React from "react"
import { View } from "react-native"
import type { ReportDTO } from "@civfix/contract"
import { makeThemedStyles } from "../../theme"
import { Text } from "../../typography"
import { Button } from "../../primitives"
import { useT } from "../../i18n"
import { ReportRowView } from "../ReportRow"
import { reportThumbUrl } from "../reportsListModel"
import { useListTimeAgo } from "../useListTimeAgo"
import { ProfileSectionHeader } from "./SectionHeadings"
import { useSectionStyles } from "./sectionStyles"


export interface ProfileReports {
  items: ReportDTO[]
  isLoading: boolean
  isError: boolean
  onOpen: (report: ReportDTO) => void
  onSeeAll: () => void
}

function ProfileReportRow({ report, onPress }: { report: ReportDTO; onPress: () => void }) {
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
  const sectionStyles = useSectionStyles()
  const { t } = useT("profile-view")
  return (
    <View style={styles.reportsSection}>
      <ProfileSectionHeader>{t("reports.section")}</ProfileSectionHeader>
      {reports.isLoading ? (
        <Text variant="footnote" style={sectionStyles.empty}>{t("reports.loading")}</Text>
      ) : reports.isError ? (
        <Text variant="footnote" style={sectionStyles.empty}>{t("reports.error")}</Text>
      ) : reports.items.length === 0 ? (
        <Text variant="footnote" style={sectionStyles.empty}>{t("reports.empty")}</Text>
      ) : (
        <View style={styles.reportList}>
          {reports.items.map((report) => (
            <ProfileReportRow
              key={report.id}
              report={report}
              onPress={() => reports.onOpen(report)}
            />
          ))}
          <View style={styles.seeAll}>
            <Button
              label={t("reports.see_all", { count: totalCount })}
              variant="tertiary"
              size="compact"
              onPress={reports.onSeeAll}
            />
          </View>
        </View>
      )}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  reportsSection: {
    marginTop: t.space["1"],
  },
  reportList: {
    overflow: "hidden",
  },
  seeAll: {
    alignItems: "flex-start",
    paddingTop: t.space["2"],
  },
}))

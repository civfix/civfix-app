import { View, Pressable, StyleSheet } from "react-native"
import type { ReportDTO } from "@civfix/contract"
import { makeThemedStyles, useTheme, focusRingProps } from "../../theme"
import { Text, Icon, iconMap } from "../../typography"
import { useT } from "../../i18n"
import { ReportRowView } from "../ReportRow"
import { reportThumbUrl } from "../reportsListModel"
import { useListTimeAgo } from "../useListTimeAgo"
import { SectionEyebrow } from "./SectionHeadings"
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
      lat={report.lat}
      lng={report.lng}
      thumbUrl={reportThumbUrl(report)}
      subtitle={report.addr?.trim() || t("reports.row_location_pending")}
      when={timeAgo(report.createdAt)}
      frame="row"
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
  const th = useTheme()
  const { t } = useT("profile-view")
  return (
    <View style={styles.reportsSection}>
      <SectionEyebrow>{t("reports.section")}</SectionEyebrow>
      {reports.isLoading ? (
        <Text style={sectionStyles.empty}>{t("reports.loading")}</Text>
      ) : reports.isError ? (
        <Text style={sectionStyles.empty}>{t("reports.error")}</Text>
      ) : reports.items.length === 0 ? (
        <Text style={sectionStyles.empty}>{t("reports.empty")}</Text>
      ) : (
        <View style={styles.reportList}>
          {reports.items.map((report) => (
            <ProfileReportRow
              key={report.id}
              report={report}
              onPress={() => reports.onOpen(report)}
            />
          ))}
          <Pressable
            onPress={reports.onSeeAll}
            accessibilityRole="button"
            accessibilityLabel={t("reports.see_all_a11y")}
            {...focusRingProps}
            style={({ pressed }) => [
              styles.seeAllReports,
              pressed ? styles.seeAllReportsPressed : null,
            ]}
          >
            <Text style={styles.seeAllReportsText}>
              {t("reports.see_all", { count: totalCount })}
            </Text>
            <Icon icon={iconMap.ChevronRight} size={15} color={th.colors.brand.bloom} />
          </Pressable>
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
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.border,
    paddingHorizontal: t.space["3"],
    ...t.shadows.s1,
  },
  seeAllReports: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: t.space["1"],
    paddingHorizontal: t.space["3"],
  },
  seeAllReportsPressed: {
    opacity: 0.82,
  },
  seeAllReportsText: {
    fontFamily: t.fontFamily.bodyBold,
    fontSize: 12.5,
    color: t.colors.accentText,
  },
}))

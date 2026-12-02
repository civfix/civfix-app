import { View, Pressable } from "react-native"
import type { ReportDTO } from "@civfix/contract"
import {
  makeThemedStyles,
  useTheme,
  focusRingProps,
  webHover,
  webTransition,
  MIN_TOUCH_TARGET,
} from "../../theme"
import { Text, Icon, iconMap } from "../../typography"
import { EmptyState, SkeletonList } from "../../primitives"
import { useT } from "../../i18n"
import { ReportRowView } from "../ReportRow"
import { reportThumbUrl } from "../reportsListModel"
import { useListTimeAgo } from "../useListTimeAgo"
import { SectionEyebrow } from "./SectionHeadings"

const SKELETON_ROWS = 3

export interface ProfileReports {
  items: ReportDTO[]
  isLoading: boolean
  isError: boolean
  onOpen: (report: ReportDTO) => void
  onSeeAll: () => void
  onRetry: () => void
}

function ProfileReportRow({
  report,
  onPress,
  last,
}: {
  report: ReportDTO
  onPress: () => void
  last: boolean
}) {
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
      divider={!last}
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
  return (
    <View style={styles.reportsSection}>
      <SectionEyebrow>{t("reports.section")}</SectionEyebrow>
      <ProfileReportsList reports={reports} totalCount={totalCount} />
    </View>
  )
}

function ProfileReportsList({
  reports,
  totalCount,
}: {
  reports: ProfileReports
  totalCount: number
}) {
  const th = useTheme()
  const { t } = useT("profile-view")
  const { t: tCommon } = useT("common")
  if (reports.isLoading) return <SkeletonList rows={SKELETON_ROWS} kind="report" />
  if (reports.isError) {
    return (
      <EmptyState
        variant="inline"
        tone="neutral"
        icon={iconMap.CloudOff}
        iconColor={th.colors.textSubtle}
        title={t("reports.error")}
        cta={{ label: tCommon("try_again"), onPress: reports.onRetry, variant: "outline" }}
      />
    )
  }
  if (reports.items.length === 0) {
    return (
      <EmptyState
        variant="inline"
        icon={iconMap.MapPin}
        title={t("reports.empty")}
        body={t("reports.empty_body")}
      />
    )
  }
  const seeAll = totalCount > reports.items.length
  return (
    <View>
      {reports.items.map((report, index) => (
        <ProfileReportRow
          key={report.id}
          report={report}
          last={index === reports.items.length - 1}
          onPress={() => reports.onOpen(report)}
        />
      ))}
      {seeAll ? <SeeAllReports count={totalCount} onPress={reports.onSeeAll} /> : null}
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
        webHover(state) || state.pressed ? styles.seeAllActive : null,
      ]}
    >
      <Text variant="label" color={th.colors.accentText} style={styles.seeAllText}>
        {t("reports.see_all", { count })}
      </Text>
      <Icon icon={iconMap.ChevronRight} size={16} color={th.colors.accentText} />
    </Pressable>
  )
}

const useStyles = makeThemedStyles((t) => ({
  reportsSection: {
    marginTop: t.space["1"],
  },
  seeAll: {
    minHeight: MIN_TOUCH_TARGET,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: t.space["1"],
    marginTop: t.space["1"],
    borderRadius: t.radius.sm,
  },
  seeAllActive: {
    opacity: 0.7,
  },
  seeAllText: {
    fontFamily: t.fontFamily.bodySemiBold,
  },
}))

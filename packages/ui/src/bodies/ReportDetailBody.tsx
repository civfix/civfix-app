import React, { useEffect, useMemo } from "react"
import { View } from "react-native"
import type { ReportDTO } from "@civfix/contract"
import { ErrorCode, appErrorCode, isVerifiedReportAddress } from "@civfix/contract"
import { makeThemedStyles, radius, useTheme, headingLevel } from "../theme"
import { Text, Icon, iconMap } from "../typography"
import {
  ReportMetaLine,
  IconButton,
  SectionHeader,
  EmptyState,
  SkeletonBlock,
  SkeletonGroup,
  SkeletonText,
  ReportContentSheet,
  PopoverMenu,
} from "../primitives"
import { useReport } from "../data"
import { reportKindLabelKey } from "../report/categoryLabel"
import { AddressRow } from "./AddressRow"
import { usePageIsActive } from "../shell/pageActive"
import { useScrollHost } from "../shell/ScrollHost"
import { useNavStore } from "../nav"
import { useMapFocus } from "../map"
import { useT, useRelativeTime } from "../i18n"
import { TimelineRow } from "./reportDetail/TimelineRow"
import { buildTimeline } from "./reportDetail/timelineModel"
import { ReportActions } from "./reportDetail/ReportActions"
import { ReportLinkedEvents } from "./reportDetail/ReportLinkedEvents"
import { ReportGallery } from "./reportDetail/ReportGallery"
import { HostDraftBar } from "./reportDetail/HostDraftBar"
import { GALLERY_ASPECT_RATIO } from "./reportDetail/galleryStyles"
import { useReportContentSheet } from "./reportDetail/useReportContentSheet"
import { useReportTitleMenu } from "./reportDetail/useReportTitleMenu"

function ReportDetailContent({ report }: { report: ReportDTO }) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("report-detail")
  const { relative } = useRelativeTime()
  const { ScrollView } = useScrollHost()
  const typeLabel = t(reportKindLabelKey(report.category, report.type))
  const title = report.title?.trim() || typeLabel
  // The record reads newest first: the latest update is what someone opening a report came to see.
  const timeline = useMemo(() => buildTimeline(report, t, relative).reverse(), [report, t, relative])

  const isActive = usePageIsActive()
  useEffect(() => {
    if (!isActive) return
    useMapFocus.getState().setReport({
      id: report.id,
      lat: report.lat,
      lng: report.lng,
      category: report.category,
    })
    useNavStore.getState().setSnap(1)
    return () => useMapFocus.getState().clearFor(report.id)
  }, [isActive, report.id, report.lat, report.lng, report.category])

  const contentSheet = useReportContentSheet(report.id)
  const titleMenu = useReportTitleMenu(report, title, contentSheet.open)

  return (
    <View style={styles.detailRoot}>
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <HostDraftBar reportId={report.id} />

      <ReportGallery report={report} onReportPhoto={contentSheet.onReportGalleryPhoto} />

      <View style={styles.head}>
        <View style={styles.titleRow}>
          <Text variant="title2" style={styles.title} accessibilityRole="header" {...headingLevel(2)}>
            {title}
          </Text>
          <View>
            <IconButton
              ref={titleMenu.titleMenuAnchorRef}
              icon={iconMap.Ellipsis}
              accessibilityLabel={t("title_menu.options_a11y")}
              expanded={titleMenu.titleMenuOpen}
              onPress={titleMenu.openTitleMenu}
              color={th.colors.text2}
              style={styles.titleMenu}
            />
            <PopoverMenu
              visible={titleMenu.titleMenuOpen}
              anchorRect={titleMenu.titleMenuRect}
              onClose={titleMenu.closeTitleMenu}
              items={titleMenu.titleMenuItems}
            />
          </View>
        </View>
        <ReportMetaLine status={report.status} kind={typeLabel} when={relative(report.createdAt)} />
        {report.addr ? (
          <AddressRow
            address={report.addr}
            point={{ lat: report.lat, lng: report.lng }}
            focusTarget={{ kind: "report", id: report.id, category: report.category }}
            precision={report.addrPrecision ?? null}
            verified={isVerifiedReportAddress(report.addrSource, report.addrPrecision, report.addr)}
            title={title}
            numberOfLines={0}
          />
        ) : null}
        {report.mine && report.visibility === "hidden" ? (
          <View style={styles.hiddenNote} accessibilityRole="text">
            <Icon icon={iconMap.Lock} size="sm" color={th.colors.text2} />
            <Text variant="footnote" color={th.colors.text2} style={styles.hiddenNoteText}>
              {t("hidden_banner")}
            </Text>
          </View>
        ) : null}
      </View>

      <ReportActions report={report} onShare={titleMenu.onShare} />

      {report.description ? <Text variant="body" style={styles.description}>{report.description}</Text> : null}

      <ReportLinkedEvents events={report.linkedEvents} />

      <View>
        <SectionHeader title={t("updates_label")} />
        {timeline.map((node, i) => (
          <TimelineRow key={i} node={node} last={i === timeline.length - 1} />
        ))}
      </View>

      {report.referenceCode ? (
        <Text variant="footnote" color={th.colors.text3} selectable>
          {t("reference", { code: report.referenceCode })}
        </Text>
      ) : null}

      <ReportContentSheet
        visible={contentSheet.target !== null}
        subjectLabel={contentSheet.target?.label ?? t("subject_label.content")}
        pending={contentSheet.pending}
        error={contentSheet.failed ? t("content_report.error") : null}
        onSubmit={contentSheet.submit}
        onClose={contentSheet.close}
      />
    </ScrollView>
    </View>
  )
}

function ReportDetailSkeleton() {
  const styles = useStyles()
  const { ScrollView } = useScrollHost()
  return (
    <View style={styles.detailRoot}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <SkeletonBlock
          width="100%"
          height="auto"
          radius={radius.lg}
          style={styles.skeletonHero}
        />
        <SkeletonGroup style={styles.skeletonHead}>
          <SkeletonText width="82%" height={20} />
          <SkeletonText width="34%" height={12} />
          <SkeletonText width="58%" height={12} />
        </SkeletonGroup>
        <SkeletonGroup style={styles.skeletonBlocks}>
          <SkeletonText width="100%" height={14} />
          <SkeletonText width="92%" height={14} />
          <SkeletonText width="64%" height={14} />
        </SkeletonGroup>
      </ScrollView>
    </View>
  )
}

export function ReportDetailBody({ id }: { id: string }) {
  const styles = useStyles()
  const { t } = useT("report-detail")
  const query = useReport(id)

  if (query.isLoading) return <ReportDetailSkeleton />
  if (appErrorCode(query.error) === ErrorCode.NOT_FOUND) {
    // A retry cannot bring back a removed report, so the way on is the map, not "Try again".
    return (
      <View style={styles.stateFill}>
        <EmptyState
          variant="detail"
          icon={iconMap.Map}
          title={t("gone.title")}
          body={t("gone.body")}
          cta={{ label: t("gone.cta"), onPress: () => useNavStore.getState().selectView("map") }}
        />
      </View>
    )
  }
  if (query.isError || !query.data) {
    return (
      <View style={styles.stateFill}>
        <EmptyState
          kind="error"
          variant="detail"
          icon={iconMap.CloudOff}
          title={t("loading_error.title")}
          body={t("loading_error.body")}
          onRetry={() => void query.refetch()}
        />
      </View>
    )
  }

  return <ReportDetailContent report={query.data} />
}

const useStyles = makeThemedStyles((t) => ({
  detailRoot: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["4"],
    paddingBottom: t.space["10"],
    gap: t.space["5"],
  },
  stateFill: {
    flex: 1,
  },
  skeletonHead: {
    gap: t.space["3"],
  },
  skeletonHero: {
    aspectRatio: GALLERY_ASPECT_RATIO,
  },
  skeletonBlocks: {
    gap: t.space["2"],
  },

  head: {
    gap: t.space["2"],
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: t.space["2"],
  },
  title: {
    flex: 1,
    color: t.colors.text,
  },
  titleMenu: {
    marginTop: -t.space["2"],
    marginRight: -t.space["3"],
  },
  hiddenNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  hiddenNoteText: {
    flexShrink: 1,
  },
  description: {
    color: t.colors.text,
  },
}))

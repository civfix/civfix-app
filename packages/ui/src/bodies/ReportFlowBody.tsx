import React, { useCallback, useEffect, useRef, useState } from "react"
import { View, StyleSheet } from "react-native"
import { makeThemedStyles, motion, useLayoutMode, useTheme } from "../theme"
import { Text } from "../typography"
import { Button, KeyboardPinnedFooter, KeyboardPinnedSurface, useToast } from "../primitives"
import { PortraitMapPickStep } from "../map"
import { useNavStore } from "../nav"
import { useScrollHost } from "../shell/ScrollHost"
import { ScreenHeader } from "../shell/ScreenHeader"
import { announce } from "../announce"
import { useCamera } from "../capabilities"
import type { CapturedMedia } from "../capabilities"
import { useDraftReportStore, captureSeedsNewReport } from "../report/draftStore"
import { usePostComposerStore } from "./postComposerStore"
import {
  stepFor,
  missingForSend,
  readinessOf,
  rendersEmbeddedViewfinder,
  viewfinderResumeGraceEligible,
  viewfinderSessionActive,
} from "../report/wizardSteps"
import { useT } from "../i18n"
import { CaptureStart, PhotoStrip } from "./reportFlow/CaptureStep"
import { CategorySection } from "./reportFlow/CategoryStep"
import { DetailsSection, ShareSection } from "./reportFlow/DetailsStep"
import { LocationSection } from "./reportFlow/LocationStep"
import { SubmitState } from "./reportFlow/SubmitState"
import { usePickLayer } from "./reportFlow/usePickLayer"
import { useReportRunClaim } from "./reportFlow/useReportRunClaim"
import { useReportSubmitFlow } from "./reportFlow/useReportSubmitFlow"

const VIEWFINDER_MOUNT_DELAY_MS = motion.pagePush.duration

/**
 * Filing a report is two screens: a capture start while the draft is empty, then one compose screen that
 * holds the photos, the type, the place and the details, and sends. Nothing is asked twice and no step
 * exists only to hold a Continue button.
 */
export function ReportFlowBody() {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("report-wizard")
  const { ScrollView } = useScrollHost()
  const fromComposer = usePostComposerStore((s) => s.claimedCreate) === "report"
  const mode = useLayoutMode()
  const camera = useCamera()
  const Viewfinder = camera.Viewfinder ?? null
  const toast = useToast()
  const stackNonEmpty = useNavStore((s) => s.stack.length > 0)
  const runActive = useNavStore((s) => s.view === "report")

  useReportRunClaim(runActive)

  const step = useDraftReportStore((s) => stepFor(s.draft))
  const hasMedia = useDraftReportStore((s) => s.draft.media.length > 0)
  const missing = useDraftReportStore((s) => missingForSend(readinessOf(s.draft)))
  const { submitPhase, submitError, submitRecovery, result, shareSnapshot, runSubmit, editAfterFailure } =
    useReportSubmitFlow({ fromComposer })

  const [viewfinderMountable, setViewfinderMountable] = useState(false)
  useEffect(() => {
    const handle = setTimeout(() => setViewfinderMountable(true), VIEWFINDER_MOUNT_DELAY_MS)
    return () => clearTimeout(handle)
  }, [])
  const viewfinderVisible = rendersEmbeddedViewfinder(step, Viewfinder != null, mode)
  const viewfinderMounted = viewfinderVisible && viewfinderMountable
  const sessionActive = viewfinderSessionActive(step, viewfinderMounted, stackNonEmpty, runActive)
  const sessionResumeGrace = viewfinderResumeGraceEligible(step, viewfinderMounted, stackNonEmpty, runActive)

  useEffect(() => {
    announce(step === "capture" ? t("capture.start_title") : t("header.title"))
  }, [step, t])

  const leave = useCallback(() => useNavStore.getState().leaveReportFlow(), [])
  const scrollRef = useRef<{ scrollToEnd?: (opts: { animated?: boolean }) => void } | null>(null)
  const revealEnd = useCallback(() => scrollRef.current?.scrollToEnd?.({ animated: true }), [])

  const landViewfinderCapture = useCallback(
    async (media: CapturedMedia) => {
      if (await camera.exceedsVideoLimits?.(media)) {
        toast.show(t("common:media.video_limits"), { variant: "error" })
        return
      }
      const store = useDraftReportStore.getState()
      if (captureSeedsNewReport(store.draft)) store.startFromCapture(media)
      else store.addCapture(media)
    },
    [camera, toast, t],
  )
  const onViewfinderCaptured = useCallback(
    (media: CapturedMedia) => void landViewfinderCapture(media),
    [landViewfinderCapture],
  )

  const { pickPoint, pickPin, pickCenter, openPicker, onPickConfirm, onPickCancel, pickLayerOpen, pickLayerMounted } =
    usePickLayer({ hasMedia, stackNonEmpty, runActive })

  if (submitPhase !== "idle") {
    return (
      <View style={styles.root}>
        <SubmitState
          phase={submitPhase}
          error={submitError}
          retryable={submitRecovery?.retryable ?? true}
          result={result}
          share={shareSnapshot}
          onRetry={runSubmit}
          onEdit={editAfterFailure}
        />
      </View>
    )
  }

  return (
    <KeyboardPinnedSurface style={styles.root}>
      <View style={styles.header}>
        <ScreenHeader title={t("header.title")} leading="close" onBack={leave} backLabel={t("header.close")} />
      </View>

      {viewfinderVisible ? (
        <View style={styles.viewfinderLayer}>
          {viewfinderMounted && Viewfinder ? (
            <Viewfinder active={sessionActive} resumeGrace={sessionResumeGrace} onCaptured={onViewfinderCaptured} />
          ) : null}
        </View>
      ) : step === "capture" ? (
        <View style={styles.captureBody}>
          <CaptureStart mode={mode} />
        </View>
      ) : (
        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <PhotoStrip />
          <CategorySection />
          <LocationSection onOpenPicker={openPicker} />
          <DetailsSection />
          {fromComposer ? null : <ShareSection onReveal={revealEnd} />}
        </ScrollView>
      )}

      {step === "compose" ? (
        <KeyboardPinnedFooter style={styles.footer}>
          {missing ? (
            <Text variant="footnote" color={th.colors.text2} style={styles.missing}>
              {t(`footer.missing.${missing}`)}
            </Text>
          ) : null}
          <Button label={t("footer.send")} onPress={runSubmit} disabled={missing !== null} />
        </KeyboardPinnedFooter>
      ) : null}

      <PortraitMapPickStep
        visible={pickLayerMounted}
        inert={!pickLayerOpen}
        presentation="layer"
        value={pickPoint}
        initialCenter={pickCenter.center}
        centerSettled={pickCenter.settled}
        onConfirm={onPickConfirm}
        onCancel={onPickCancel}
        pin={pickPin}
      />
    </KeyboardPinnedSurface>
  )
}

const useStyles = makeThemedStyles((t) => ({
  root: { flex: 1 },
  header: {
    flexShrink: 0,
    paddingHorizontal: t.space["4"],
    paddingVertical: t.space["1"],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.colors.separator,
  },
  scroll: { flex: 1 },
  viewfinderLayer: {
    flex: 1,
    marginTop: t.space["2"],
    backgroundColor: t.colors.bg,
  },
  captureBody: {
    flex: 1,
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["4"],
    paddingBottom: t.space["4"],
  },
  content: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["4"],
    paddingBottom: t.space["8"],
    gap: t.space["6"],
  },
  footer: {
    gap: t.space["2"],
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["3"],
    paddingBottom: t.space["4"],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: t.colors.separator,
    backgroundColor: t.colors.bg,
  },
  missing: {
    textAlign: "center",
  },
}))

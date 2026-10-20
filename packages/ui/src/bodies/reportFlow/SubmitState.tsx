import React, { useEffect } from "react"
import { View, ActivityIndicator } from "react-native"
import { makeThemedStyles, useTheme } from "../../theme"
import { Text, Icon, iconMap } from "../../typography"
import { Button } from "../../primitives"
import { useAuthState } from "../../data"
import { useNavStore } from "../../nav"
import { announce } from "../../announce"
import type { ReportSubmitOutcome } from "../../report/submit"
import { useT } from "../../i18n"
import { FeedShareOutcomeRow } from "./FeedShareOutcomeRow"
import type { ShareSnapshot, SubmitPhase } from "./submitFlowModel"
import { SUBMIT_STATE_MAX_WIDTH } from "./flowStyles"

export function SubmitState({
  phase,
  error,
  retryable,
  result,
  share,
  onRetry,
  onEdit,
}: {
  phase: Exclude<SubmitPhase, "idle">
  error: string | null
  retryable: boolean
  result: ReportSubmitOutcome | null
  share: ShareSnapshot | null
  onRetry: () => void
  onEdit: () => void
}) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("report-wizard")
  const { isAuthenticated } = useAuthState()
  useEffect(() => {
    if (phase === "error") announce(t("submit.announce_error", { detail: error ?? "" }))
  }, [phase, error, t])
  useEffect(() => {
    if (phase === "done") {
      announce(
        result?.status === "held"
          ? t("submit.announce_held")
          : t("submit.announce_live"),
      )
    }
  }, [phase, result, t])

  if (phase === "submitting") {
    return (
      <View style={styles.stateFill}>
        <ActivityIndicator size="large" color={th.colors.action} />
        <Text variant="title2" style={styles.stateTitle}>
          {t("submit.submitting_title")}
        </Text>
        <Text variant="body" color={th.colors.text2} style={styles.stateBody}>
          {t("submit.submitting_body")}
        </Text>
      </View>
    )
  }

  if (phase === "error") {
    return (
      <View style={styles.stateFill}>
        <Icon icon={iconMap.CloudOff} size="lg" color={th.colors.danger} />
        <Text variant="title2" style={styles.stateTitle}>
          {t("submit.error_title")}
        </Text>
        <Text variant="body" color={th.colors.text2} style={styles.stateBody}>
          {error}
        </Text>
        <View style={styles.errorActions}>
          {retryable ? (
            <Button label={t("submit.try_again")} icon={iconMap.RefreshCw} onPress={onRetry} />
          ) : null}
          <Button
            label={t("submit.edit_report")}
            variant={retryable ? "secondary" : "primary"}
            onPress={onEdit}
          />
        </View>
      </View>
    )
  }

  return (
    <View style={styles.stateFill}>
      <Icon icon={iconMap.CheckCircle2} size="lg" color={th.colors.success} />
      <Text variant="title2" style={styles.stateTitle} accessibilityRole="header">
        {t("submit.success_title")}
      </Text>
      <Text variant="body" color={th.colors.text2} style={styles.stateBody}>
        {t(
          `submit.success_body_${result?.status === "held" ? "held" : "live"}${isAuthenticated ? "" : "_guest"}`,
        )}
      </Text>
      {result && share ? (
        <FeedShareOutcomeRow key={result.reportId} outcome={result.feedShare} share={share} />
      ) : null}
      {!isAuthenticated ? (
        <Text variant="caption" color={th.colors.text3} style={styles.signedOutHint}>
          {t("share.signed_out_hint")}
        </Text>
      ) : null}
      {/* Stacked full-width pair: the primary first, the secondary under it (DECISIONS "Stacked pairs"). */}
      <View style={styles.successActions}>
        <Button label={t("submit.done")} onPress={() => useNavStore.getState().leaveReportFlow()} />
        {result ? (
          <Button
            label={t("submit.view_report")}
            variant="secondary"
            onPress={() => {
              useNavStore.getState().finishReportFlow({
                kind: "pin",
                id: result.reportId,
                lat: result.lat,
                lng: result.lng,
              })
            }}
          />
        ) : null}
      </View>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  stateFill: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: t.space["6"],
  },
  stateTitle: { marginTop: t.space["4"], textAlign: "center" },
  stateBody: {
    marginTop: t.space["2"],
    textAlign: "center",
    maxWidth: 300,
  },
  errorActions: {
    marginTop: t.space["6"],
    width: "100%",
    maxWidth: SUBMIT_STATE_MAX_WIDTH,
    gap: t.space["3"],
  },
  successActions: {
    marginTop: t.space["8"],
    width: "100%",
    maxWidth: SUBMIT_STATE_MAX_WIDTH,
    gap: t.space["3"],
  },
  signedOutHint: {
    marginTop: t.space["4"],
    width: "100%",
    maxWidth: SUBMIT_STATE_MAX_WIDTH,
    textAlign: "center",
  },
}))

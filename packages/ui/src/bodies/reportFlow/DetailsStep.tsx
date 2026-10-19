import React from "react"
import { View } from "react-native"
import { MAX_REPORT_TITLE_LENGTH } from "@civfix/contract"
import { makeThemedStyles } from "../../theme"
import { Text } from "../../typography"
import { TextField } from "../../primitives"
import { ToggleRowContent } from "../../primitives/ToggleRowContent"
import { useAuthState } from "../../data"
import { useDraftReportStore } from "../../report/draftStore"
import { descriptionMaxLength } from "../../report/submit"
import { useT } from "../../i18n"
import { FEED_CAPTION_COUNTER_AT, FEED_CAPTION_MAX } from "../feedShare"

/** A form switch with no box around it: the form's rows are separated by space, not containers. */
function SwitchRow({
  label,
  helper,
  value,
  onValueChange,
}: {
  label: string
  helper?: string
  value: boolean
  onValueChange: (next: boolean) => void
}) {
  const styles = useStyles()
  return (
    <View style={styles.switchRow}>
      <ToggleRowContent label={label} hint={helper} value={value} onValueChange={onValueChange} columnStyle={styles.switchText}>
        <Text variant="body">{label}</Text>
        {helper ? <Text variant="footnote">{helper}</Text> : null}
      </ToggleRowContent>
    </View>
  )
}

export function DetailsSection() {
  const styles = useStyles()
  const { t } = useT("report-wizard")
  const title = useDraftReportStore((s) => s.draft.title)
  const description = useDraftReportStore((s) => s.draft.description)
  const flags = useDraftReportStore((s) => s.draft.flags)
  const setTitle = useDraftReportStore((s) => s.setTitle)
  const setDescription = useDraftReportStore((s) => s.setDescription)
  const setFlag = useDraftReportStore((s) => s.setFlag)
  return (
    <View style={styles.block}>
      <TextField
        label={t("details.title_label")}
        placeholder={t("details.title_placeholder")}
        value={title}
        onChangeText={setTitle}
        maxLength={MAX_REPORT_TITLE_LENGTH}
      />
      <TextField
        label={t("details.description_label")}
        placeholder={t("details.description_placeholder")}
        value={description}
        onChangeText={setDescription}
        multiline
        maxLength={descriptionMaxLength(flags)}
      />
      <View>
        <SwitchRow
          label={t("details.flag_blocking")}
          value={flags.blockingSidewalk}
          onValueChange={(v) => setFlag("blockingSidewalk", v)}
        />
        <SwitchRow
          label={t("details.flag_safety")}
          value={flags.safetyHazard}
          onValueChange={(v) => setFlag("safetyHazard", v)}
        />
      </View>
    </View>
  )
}

/** Posting to the feed is a second, optional act, so it sits last and stays one switch until it is on. */
export function ShareSection({ onReveal }: { onReveal?: () => void }) {
  const styles = useStyles()
  const { t } = useT("report-wizard")
  const { isAuthenticated } = useAuthState()
  const enabled = useDraftReportStore((s) => s.draft.shareToFeed)
  const caption = useDraftReportStore((s) => s.draft.feedCaption)
  const setShareToFeed = useDraftReportStore((s) => s.setShareToFeed)
  const setFeedCaption = useDraftReportStore((s) => s.setFeedCaption)
  if (!isAuthenticated) return null
  return (
    <View style={styles.block}>
      <SwitchRow
        label={t("share.label")}
        helper={t("share.helper")}
        value={enabled}
        onValueChange={(next) => {
          setShareToFeed(next)
          if (next && onReveal) requestAnimationFrame(onReveal)
        }}
      />
      {enabled ? (
        <TextField
          label={t("share.caption_label")}
          accessibilityLabel={t("share.caption_a11y")}
          placeholder={t("share.caption_placeholder")}
          value={caption}
          onChangeText={setFeedCaption}
          multiline
          maxLength={FEED_CAPTION_MAX}
          helper={caption.length >= FEED_CAPTION_COUNTER_AT ? String(FEED_CAPTION_MAX - caption.length) : undefined}
        />
      ) : null}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  block: {
    gap: t.space["3"],
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 48,
    paddingVertical: t.space["2"],
  },
  switchText: {
    flex: 1,
    marginRight: t.space["3"],
    gap: t.space.hair,
  },
}))

import React, { useCallback, useMemo, useState } from "react"
import { StyleSheet, View } from "react-native"
import { MAX_ANNOUNCEMENT_BODY, MAX_ANNOUNCEMENT_TITLE, appErrorCode } from "@civfix/contract"
import { makeThemedStyles } from "../../theme"
import { Text } from "../../typography"
import {
  Button,
  ChoiceField,
  FilterChip,
  KeyboardPinnedFooter,
  KeyboardPinnedSurface,
  TextField,
} from "../../primitives"
import { Markdown } from "../../primitives/Markdown"
import { useAuthState, useCleanup } from "../../data"
import { useDebouncedValue } from "../../data/hooks/useDebouncedValue"
import {
  AUDIENCE_PREVIEW_DEBOUNCE_MS,
  useAudiencePreview,
  useCreateAnnouncement,
} from "../../data/hooks/announcements"
import { cleanupHostStanding, hasHostCapability } from "../../data/hooks/host"
import { useT } from "../../i18n"
import { useNavStore } from "../../nav"
import { useScrollHost } from "../../shell/ScrollHost"
import { HostBodyState } from "./HostBodyState"
import {
  AUDIENCE_OPTIONS,
  announcementErrorKey,
  announcementReady,
  audienceFor,
  audienceReady,
  bodyCounterVisible,
  type AnnouncementAudienceKindOption,
} from "./announcementModel"

export function HostAnnounceBody({ id }: { id: string }) {
  const styles = useStyles()
  const { t } = useT("host-broadcasts")
  const { t: tEnums } = useT("enums")
  const { ScrollView } = useScrollHost()

  const cleanup = useCleanup(id)
  const create = useCreateAnnouncement(id)

  const [title, setTitle] = useState("")
  const [body, setBody] = useState("")
  const [audienceKind, setAudienceKind] = useState<AnnouncementAudienceKindOption>("all_registered")
  const [slotIds, setSlotIds] = useState<readonly string[]>([])
  const [preview, setPreview] = useState(false)
  const [errorText, setErrorText] = useState<string | null>(null)

  const slots = cleanup.data?.slots ?? []
  const viewerId = useAuthState().user?.id ?? null
  const canBroadcast = hasHostCapability(cleanupHostStanding(cleanup.data, viewerId), "broadcast")
  const audience = useMemo(() => audienceFor(audienceKind, slotIds), [audienceKind, slotIds])
  const settled = useDebouncedValue(audience, AUDIENCE_PREVIEW_DEBOUNCE_MS)
  const recipients = useAudiencePreview(id, settled, {
    enabled: canBroadcast && audienceReady(settled.kind, settled.kind === "slots" ? settled.ids : []),
  })

  const ready =
    announcementReady(body) && audienceReady(audienceKind, slotIds) && !create.isPending

  const submit = useCallback(() => {
    if (!ready || !canBroadcast) return
    setErrorText(null)
    const trimmed = title.trim()
    create.mutate(
      {
        title: trimmed.length > 0 ? trimmed : null,
        bodyMd: body.trim(),
        audience,
      },
      {
        onSuccess: (announcement) => {
          useNavStore.getState().back()
          useNavStore
            .getState()
            .push({ kind: "announcement", id, announcementId: announcement.id })
        },
        onError: (err) => setErrorText(t(announcementErrorKey(appErrorCode(err)))),
      },
    )
  }, [audience, body, canBroadcast, create, id, ready, t, title])

  const toggleSlot = useCallback((slotId: string) => {
    setSlotIds((current) =>
      current.includes(slotId)
        ? current.filter((entry) => entry !== slotId)
        : [...current, slotId],
    )
  }, [])

  if (cleanup.isError) {
    return <HostBodyState state="error" t={t} onRetry={() => void cleanup.refetch()} />
  }

  if (cleanup.data && !canBroadcast) {
    return <HostBodyState state="denied" t={t} eventId={id} />
  }

  const count = recipients.data?.recipientCount ?? null
  const sendLabel = count === null ? t("announce.send") : t("announce.send_to", { count })
  // Check-in audiences mean nothing until people can arrive, so they are offered from the start time on.
  const started = cleanup.data ? Date.parse(cleanup.data.scheduledAt) <= Date.now() : false
  const audienceOptions = AUDIENCE_OPTIONS.filter(
    (option) =>
      (started || (option !== "checked_in" && option !== "not_checked_in")) &&
      (option !== "slots" || slots.length > 1),
  ).map((option) => ({
    key: option,
    label: tEnums(`broadcastSegment.${option}`),
    ...(option === audienceKind && count !== null ? { sub: t("announce.count", { count }) } : {}),
  }))

  return (
    <KeyboardPinnedSurface style={styles.fill}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <TextField
          label={t("announce.title_label")}
          value={title}
          onChangeText={(next) => setTitle(next.slice(0, MAX_ANNOUNCEMENT_TITLE))}
          editable={!create.isPending}
          maxLength={MAX_ANNOUNCEMENT_TITLE}
        />

        {preview ? (
          <View style={styles.field}>
            <View style={styles.labelRow}>
              <Text variant="footnoteStrong" style={styles.label}>{t("announce.preview_label")}</Text>
              <Button
                variant="tertiary"
                size="compact"
                edge="end"
                label={t("announce.edit")}
                accessibilityLabel={t("announce.preview_off_a11y")}
                onPress={() => setPreview(false)}
              />
            </View>
            <View style={styles.previewBox}>
              {title.trim().length > 0 ? <Text variant="headline">{title.trim()}</Text> : null}
              {body.trim().length > 0 ? (
                <Markdown source={body} />
              ) : (
                <Text variant="footnote" style={styles.caption}>{t("announce.preview_empty")}</Text>
              )}
            </View>
          </View>
        ) : (
          <View style={styles.field}>
            <TextField
              label={t("announce.body_label")}
              helper={t("announce.markdown_hint")}
              value={body}
              onChangeText={(next) => setBody(next.slice(0, MAX_ANNOUNCEMENT_BODY))}
              editable={!create.isPending}
              maxLength={MAX_ANNOUNCEMENT_BODY}
              multiline
            />
            <View style={styles.labelRow}>
              {body.trim().length > 0 ? (
                <Button
                  variant="tertiary"
                  size="compact"
                  edge="start"
                  label={t("announce.preview")}
                  accessibilityLabel={t("announce.preview_on_a11y")}
                  onPress={() => setPreview(true)}
                />
              ) : null}
              {bodyCounterVisible(body.length) ? (
                <Text variant="footnote" style={styles.caption}>
                  {t("announce.body_counter", { used: body.length, max: MAX_ANNOUNCEMENT_BODY })}
                </Text>
              ) : null}
            </View>
          </View>
        )}

        <ChoiceField
          label={t("announce.audience_label")}
          options={audienceOptions}
          value={audienceKind}
          onChange={setAudienceKind}
          disabled={create.isPending}
        />

        {audienceKind === "slots" ? (
          <View style={styles.slots}>
            {slots.map((slot) => (
              <FilterChip
                key={slot.id}
                label={slot.title}
                selected={slotIds.includes(slot.id)}
                selection="multiple"
                onPress={() => toggleSlot(slot.id)}
              />
            ))}
          </View>
        ) : null}
      </ScrollView>

      <KeyboardPinnedFooter style={styles.footer}>
        {/* The line over Send always says why it is waiting or what it will do: an unknown count never holds
            a ready announcement back, it only changes what the line says. */}
        {errorText ? (
          <Text variant="footnote" style={styles.error} accessibilityRole="alert">
            {errorText}
          </Text>
        ) : (
          <Text variant="footnote" style={styles.caption} accessibilityLiveRegion="polite">
            {!announcementReady(body)
              ? t("announce.missing_message")
              : recipients.isError
                ? t("announce.count_unavailable_note")
                : count === 0
                  ? t("announce.nobody_note")
                  : t("announce.channels_note")}
          </Text>
        )}
        <Button label={sendLabel} onPress={submit} loading={create.isPending} disabled={!ready || !canBroadcast} />
      </KeyboardPinnedFooter>
    </KeyboardPinnedSurface>
  )
}

const useStyles = makeThemedStyles((t) => ({
  fill: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["4"],
    paddingBottom: t.space["8"],
    gap: t.space["5"],
  },
  field: {
    gap: t.space["2"],
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: t.space["2"],
  },
  label: {
    color: t.colors.text2,
  },
  caption: {
    color: t.colors.text2,
  },
  // The preview shows the announcement as people going read it: title, then the formatted message.
  previewBox: {
    gap: t.space["2"],
    padding: t.space["4"],
    borderRadius: t.radius.md,
    borderWidth: 1,
    borderColor: t.colors.outline,
    backgroundColor: t.colors.surface,
  },
  slots: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: t.space["2"],
  },
  footer: {
    gap: t.space["2"],
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["3"],
    paddingBottom: t.space["4"],
    backgroundColor: t.colors.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: t.colors.separator,
  },
  error: {
    color: t.colors.danger,
  },
}))

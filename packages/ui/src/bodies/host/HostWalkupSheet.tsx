import React, { useCallback, useState } from "react"
import { View } from "react-native"
import type { TicketTypeDTO } from "@civfix/contract"
import { ErrorCode, MAX_ATTENDEE_NAME, appErrorCode } from "@civfix/contract"
import { clampPartySize, registerOutcomeKey, sortedTicketTypes } from "@civfix/contract/host"
import { makeThemedStyles, useTheme } from "../../theme"
import { Text } from "../../typography"
import { Button, ModalCardSheet, TextField } from "../../primitives"
import { useT } from "../../i18n"
import { useWalkupRegistration } from "../../data/hooks/host"
import { TicketTypePicker } from "./registration/TicketTypePicker"
import { PartySizeStepper } from "./registration/PartySizeStepper"
import { resolveTicketTypeId } from "./registration/registrationModel"

export interface HostWalkupSheetProps {
  visible: boolean
  cleanupId: string
  ticketTypes: readonly TicketTypeDTO[]
  onClose: () => void
}

export function HostWalkupSheet({ visible, cleanupId, ticketTypes, onClose }: HostWalkupSheetProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("host-mode")
  const walkup = useWalkupRegistration(cleanupId)

  const types = sortedTicketTypes(ticketTypes)
  const [name, setName] = useState("")
  const [pickedTypeId, setPickedTypeId] = useState<string | null>(null)
  const [partySize, setPartySize] = useState(1)
  const [errorText, setErrorText] = useState<string | null>(null)

  const ticketTypeId = resolveTicketTypeId(types, pickedTypeId)

  const onClosed = useCallback(() => {
    setName("")
    setPartySize(1)
    setErrorText(null)
    setPickedTypeId(null)
    if (!walkup.isPending) walkup.reset()
  }, [walkup])

  const selected = types.find((type) => type.id === ticketTypeId) ?? null
  const trimmed = name.trim()
  const canSubmit = trimmed.length > 0 && !walkup.isPending

  const submit = useCallback(() => {
    if (!canSubmit) return
    setErrorText(null)
    walkup.mutate(
      {
        name: trimmed,
        partySize: selected ? clampPartySize(partySize, selected.maxPartySize) : 1,
        checkInNow: true,
        ...(selected ? { ticketTypeId: selected.id } : {}),
      },
      {
        onSuccess: (res) => {
          const key = registerOutcomeKey(res.outcome)
          if (key) {
            setErrorText(t(`host-ticket:${key}`))
            return
          }
          onClose()
        },
        onError: (err) =>
          setErrorText(appErrorCode(err) === ErrorCode.FORBIDDEN ? t("walkup.error_forbidden") : t("walkup.error")),
      },
    )
  }, [canSubmit, onClose, partySize, selected, t, trimmed, walkup])

  return (
    <ModalCardSheet
      visible={visible}
      onClose={onClose}
      onClosed={onClosed}
      onCommit={submit}
      title={t("walkup.title")}
      dismissLabel={t("walkup.dismiss_a11y")}
      backdropDismissDisabled={walkup.isPending}
      error={errorText}
      actions={
        <>
          <Button variant="secondary" label={t("walkup.cancel")} onPress={onClose} disabled={walkup.isPending} />
          <Button
            label={t("walkup.submit")}
            onPress={submit}
            loading={walkup.isPending}
            disabled={!canSubmit}
          />
        </>
      }
    >
      <Text variant="body" color={th.colors.text2}>
        {t("walkup.caption")}
      </Text>

      <TextField
        label={t("walkup.name_label")}
        value={name}
        onChangeText={(next) => setName(next.slice(0, MAX_ATTENDEE_NAME))}
        editable={!walkup.isPending}
        maxLength={MAX_ATTENDEE_NAME}
        autoCapitalize="words"
        autoCorrect={false}
      />

      {types.length > 1 ? (
        <View style={styles.section}>
          <Text variant="footnoteStrong">{t("walkup.type_label")}</Text>
          <TicketTypePicker
            ticketTypes={types}
            selectedId={ticketTypeId}
            onSelect={setPickedTypeId}
            disabled={walkup.isPending}
          />
        </View>
      ) : null}

      {selected ? (
        <PartySizeStepper
          value={partySize}
          max={selected.maxPartySize}
          onChange={setPartySize}
          disabled={walkup.isPending}
        />
      ) : null}
    </ModalCardSheet>
  )
}

const useStyles = makeThemedStyles((t) => ({
  section: {
    gap: t.space["2"],
  },
}))

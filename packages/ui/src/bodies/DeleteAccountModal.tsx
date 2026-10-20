import { useEffect, useRef, useState } from "react"
import { View } from "react-native"
import { makeThemedStyles, useTheme } from "../theme"
import { Text } from "../typography"
import { ModalCardSheet, Button, SegmentedCodeInput, type SegmentedCodeInputHandle } from "../primitives"
import { MODAL_DISMISS_FOCUS_DELAY_MS } from "./modalFocusDelay"
import { useRequestEmailCode, useDeleteAccount } from "../data"
import { EMAIL_OTP_CODE_LENGTH, ErrorCode, errorCopyKey, type ErrorCodeTable } from "@civfix/contract"
import { useT } from "../i18n"

type TFn = (key: string, opts?: Record<string, unknown>) => string

export interface DeleteAccountModalProps {
  visible: boolean
  email: string | null | undefined
  onClose: () => void
}

const SEND_ERROR_KEYS: ErrorCodeTable<string> = {
  [ErrorCode.RATE_LIMITED]: "sendError.rateLimited",
  [ErrorCode.VALIDATION]: "sendError.validation",
}

const DELETE_ERROR_KEYS: ErrorCodeTable<string> = {
  [ErrorCode.UNAUTHORIZED]: "deleteError.unauthorized",
  [ErrorCode.RATE_LIMITED]: "deleteError.rateLimited",
  [ErrorCode.VALIDATION]: "deleteError.validation",
}

function sendErrorMessage(err: unknown, t: TFn): string {
  return t(errorCopyKey(err, SEND_ERROR_KEYS, "sendError.generic"))
}

function deleteErrorMessage(err: unknown, t: TFn): string {
  return t(errorCopyKey(err, DELETE_ERROR_KEYS, "deleteError.generic"))
}

/**
 * What deletion does, in the order a person weighs it. `contentRemains` is the one line product and counsel
 * still have to settle: it says reports and posts stay visible, while the erasure code unlists them.
 */
const CONSEQUENCE_KEYS = ["consequence.identity", "warn.contentRemains", "consequence.events", "consequence.messages"] as const

/**
 * Delete account in two steps: what happens and where the code goes, then the code. Only the last button is
 * drawn as destructive; the first one sends an email and changes nothing.
 */
export function DeleteAccountModal({ visible, email, onClose }: DeleteAccountModalProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("account-delete")
  const requestCode = useRequestEmailCode()
  const del = useDeleteAccount()
  const [step, setStep] = useState<"intro" | "verify">("intro")
  const [code, setCode] = useState("")
  const [sendError, setSendError] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [codeFocusRequest, setCodeFocusRequest] = useState(0)
  const codeRef = useRef<SegmentedCodeInputHandle>(null)

  useEffect(() => {
    if (visible) {
      setStep("intro")
      setCode("")
      setSendError(null)
      setDeleteError(null)
    }
  }, [visible])

  useEffect(() => {
    if (!visible || codeFocusRequest === 0) return
    const timer = setTimeout(() => codeRef.current?.focus(), MODAL_DISMISS_FOCUS_DELAY_MS)
    return () => clearTimeout(timer)
  }, [visible, codeFocusRequest])

  const sendCode = () => {
    if (!email || requestCode.isPending) return
    setSendError(null)
    requestCode.mutate(
      { email },
      {
        onSuccess: () => {
          setStep("verify")
          setCode("")
          setDeleteError(null)
          setCodeFocusRequest((n) => n + 1)
        },
        onError: (e) => setSendError(sendErrorMessage(e, t)),
      },
    )
  }

  const confirmDelete = () => {
    if (code.length !== EMAIL_OTP_CODE_LENGTH || del.isPending) return
    setDeleteError(null)
    del.mutate({ emailOtp: code }, { onError: (e) => setDeleteError(deleteErrorMessage(e, t)) })
  }

  const actions = !email ? (
    <Button variant="secondary" label={t("actions.close")} onPress={onClose} />
  ) : step === "intro" ? (
    <>
      <Button variant="secondary" label={t("actions.cancel")} onPress={onClose} />
      <Button
        label={requestCode.isPending ? t("actions.sending") : t("actions.emailCode")}
        onPress={sendCode}
        loading={requestCode.isPending}
        accessibilityLabel={t("a11y.emailCode")}
      />
    </>
  ) : (
    <>
      <Button variant="secondary" label={t("actions.cancel")} onPress={onClose} />
      <Button
        label={t("actions.deleteConfirm")}
        variant="destructive"
        onPress={confirmDelete}
        loading={del.isPending}
        disabled={code.length !== EMAIL_OTP_CODE_LENGTH}
        accessibilityLabel={t("a11y.deleteConfirm")}
      />
    </>
  )

  return (
    <ModalCardSheet
      visible={visible}
      onClose={onClose}
      onCommit={step === "verify" ? confirmDelete : undefined}
      title={t("title")}
      dismissLabel={t("a11y.dismiss")}
      actions={actions}
    >
      {!email ? (
        <Text variant="body">{t("noEmail.body")}</Text>
      ) : step === "intro" ? (
        <>
          <Text variant="body">{t("lede")}</Text>
          <View style={styles.list}>
            {CONSEQUENCE_KEYS.map((key) => (
              <View key={key} style={styles.item}>
                <View style={styles.bullet} />
                <Text variant="footnote" color={th.colors.text} style={styles.itemText}>
                  {t(key)}
                </Text>
              </View>
            ))}
          </View>
          <Text variant="footnote">
            {t("intro.sendPre")}
            <Text variant="footnoteStrong" color={th.colors.text}>{email}</Text>
            {t("intro.sendPost")}
          </Text>
          {sendError ? (
            <Text variant="footnote" color={th.colors.danger} accessibilityRole="alert" accessibilityLiveRegion="polite">
              {sendError}
            </Text>
          ) : null}
        </>
      ) : (
        <>
          <Text variant="body">
            {t("verify.enterPre")}
            <Text variant="headline">{email}</Text>
            {t("verify.enterPost")}
          </Text>
          <View style={styles.codeBlock}>
            <SegmentedCodeInput
              ref={codeRef}
              value={code}
              onChangeText={(next) => {
                setCode(next)
                if (deleteError) setDeleteError(null)
              }}
              length={EMAIL_OTP_CODE_LENGTH}
              editable={!del.isPending}
              autoFocus={false}
            />
            {deleteError ? (
              <Text variant="footnote" color={th.colors.danger} accessibilityRole="alert" accessibilityLiveRegion="polite">
                {deleteError}
              </Text>
            ) : null}
            {sendError ? (
              <Text variant="footnote" color={th.colors.danger} accessibilityRole="alert" accessibilityLiveRegion="polite">
                {sendError}
              </Text>
            ) : null}
          </View>
          <Text variant="footnote">{t("verify.final")}</Text>
          <View style={styles.resend}>
            <Button
              variant="tertiary"
              size="compact"
              edge="start"
              label={requestCode.isPending ? t("actions.sending") : t("actions.resend")}
              onPress={sendCode}
              disabled={requestCode.isPending}
            />
          </View>
        </>
      )}
    </ModalCardSheet>
  )
}

const useStyles = makeThemedStyles((t) => ({
  list: {
    gap: t.space["2"],
  },
  item: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: t.space["3"],
  },
  bullet: {
    width: t.space["1"],
    height: t.space["1"],
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.text2,
    marginTop: t.space["2"],
  },
  itemText: {
    flex: 1,
  },
  resend: {
    alignItems: "flex-start",
  },
  codeBlock: {
    gap: t.space["2"],
  },
}))

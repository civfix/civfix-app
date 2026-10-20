import React, { useCallback, useEffect, useMemo, useState } from "react"
import { View } from "react-native"
import { TextField } from "../../../primitives/TextField"
import {
  EMAIL_MAX_LENGTH,
  MAX_GUEST_NAME,
  type EventAnswerValue,
  type EventQuestionDTO,
  type GuestContactChannel,
  type TicketTypeDTO,
  appErrorCode,
  appErrorFields,
} from "@civfix/contract"
import {
  answerPayload,
  clampPartySize,
  missingRequired,
  sortedTicketTypes,
  visibleQuestions,
  type AnswerMap,
} from "@civfix/contract/host"
import { makeThemedStyles, useTheme } from "../../../theme"
import { Text, Icon, iconMap } from "../../../typography"
import { useT } from "../../../i18n"
import {
  useAuthState,
  useGetTurnstileToken,
  useGuestRsvpRequest,
  useGuestRsvpVerify,
} from "../../../data"
import { TicketTypePicker } from "./TicketTypePicker"
import { PartySizeStepper } from "./PartySizeStepper"
import { RegistrationQuestions } from "./RegistrationQuestions"
import { ConsentChecks } from "./ConsentChecks"
import {
  EMPTY_CONSENT,
  consentAccepted,
  consentPayload,
  type ConsentState,
} from "./consentModel"
import { Button } from "../../../primitives/Button"
import { SegmentedCodeInput } from "../../../primitives/SegmentedCodeInput"
import { ModalCardSheet } from "../../../primitives/ModalCardSheet"
import { SegmentedControl } from "../../../primitives/SegmentedControl"
import {
  GUEST_RSVP_CODE_LENGTH,
  GUEST_RSVP_TURNSTILE_ACTION,
  RESEND_COUNTDOWN_TICK_MS,
  answersWithDefaults,
  canSubmitGuestForm,
  effectiveTicketTypeId,
  emptyGuestRsvpForm,
  formatGuestPhone,
  guestAttemptsExhausted,
  guestContactPayload,
  guestNameValue,
  guestRequestErrorKey,
  guestResendReadyAt,
  guestResendSecondsLeft,
  guestRsvpCommitFor,
  guestSmsUnavailable,
  guestVerifyErrorKey,
  type GuestContactPayload,
  type GuestRsvpCommit,
  type GuestRsvpFormState,
  type GuestRsvpStep,
} from "./guestRsvpModel"

const CHANNELS: readonly GuestContactChannel[] = ["email", "sms"]

const NO_TICKET_TYPES: readonly TicketTypeDTO[] = []
const NO_QUESTIONS: readonly EventQuestionDTO[] = []

const FULL_WIDTH = { flex: 1 } as const

export interface GuestRsvpSheetProps {
  visible: boolean
  cleanupId: string
  nextPath: string
  onClose: () => void
  ticketTypes?: readonly TicketTypeDTO[]
  questions?: readonly EventQuestionDTO[]
  /** The event has slots: a guest is signed up for the event, never a slot, so the form says so. */
  hasSlots?: boolean
  /** Called with the guest's name once the code is confirmed, so the page can show them as going. */
  onSignedUp?: (name: string) => void
}

export function GuestRsvpSheet({
  visible,
  cleanupId,
  onClose,
  ticketTypes = NO_TICKET_TYPES,
  questions = NO_QUESTIONS,
  hasSlots = false,
  onSignedUp,
}: GuestRsvpSheetProps) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("event-guest-rsvp")
  const { guestSmsEnabled } = useAuthState()
  const getTurnstileToken = useGetTurnstileToken()
  const request = useGuestRsvpRequest(cleanupId)
  const verify = useGuestRsvpVerify(cleanupId)

  const [step, setStep] = useState<GuestRsvpStep>("form")
  const [form, setForm] = useState<GuestRsvpFormState>(() => emptyGuestRsvpForm())
  const [sentTo, setSentTo] = useState<GuestContactPayload | null>(null)
  const [code, setCode] = useState("")
  const [resendReadyAt, setResendReadyAt] = useState<number | null>(null)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [smsBlocked, setSmsBlocked] = useState(false)
  const [exhausted, setExhausted] = useState(false)
  const [localErrorKey, setLocalErrorKey] = useState<string | null>(null)
  const [sendingCode, setSendingCode] = useState(false)

  const types = useMemo(() => sortedTicketTypes(ticketTypes), [ticketTypes])
  const hasTypes = types.length > 0
  const [chosenTicketTypeId, setTicketTypeId] = useState<string | null>(null)
  const ticketTypeId = effectiveTicketTypeId(types, chosenTicketTypeId)
  const [partySize, setPartySize] = useState(1)
  const [typedAnswers, setAnswers] = useState<AnswerMap>({})
  const answers = useMemo(() => answersWithDefaults(questions, typedAnswers), [questions, typedAnswers])
  const [consent, setConsent] = useState<ConsentState>(EMPTY_CONSENT)
  const [invalidQuestions, setInvalidQuestions] = useState<ReadonlySet<string>>(() => new Set())
  const selectedType = useMemo(
    () => types.find((type) => type.id === ticketTypeId) ?? null,
    [types, ticketTypeId],
  )
  const shownQuestions = useMemo(
    () => visibleQuestions(questions, ticketTypeId, answers),
    [questions, ticketTypeId, answers],
  )

  const smsOffered = guestSmsEnabled === true && !smsBlocked
  const sendPending = sendingCode || request.isPending

  const sendingRef = React.useRef(false)
  const sendSeqRef = React.useRef(0)
  const abortSend = useCallback(() => {
    sendSeqRef.current += 1
    sendingRef.current = false
  }, [])
  const settleSend = useCallback(() => {
    abortSend()
    setSendingCode(false)
  }, [abortSend])

  const resetAll = useCallback(() => {
    setStep("form")
    setForm(emptyGuestRsvpForm())
    setTicketTypeId(null)
    setPartySize(1)
    setAnswers({})
    setConsent(EMPTY_CONSENT)
    setInvalidQuestions(new Set())
    setSentTo(null)
    setCode("")
    setResendReadyAt(null)
    setSmsBlocked(false)
    setExhausted(false)
    setLocalErrorKey(null)
    settleSend()
    request.reset()
    verify.reset()
  }, [request, settleSend, verify])

  const resetRef = React.useRef(resetAll)
  resetRef.current = resetAll
  useEffect(() => {
    resetRef.current()
    return abortSend
  }, [visible, abortSend])

  useEffect(() => {
    if (!visible || step !== "code") return
    const id = setInterval(() => setNowMs(Date.now()), RESEND_COUNTDOWN_TICK_MS)
    return () => clearInterval(id)
  }, [visible, step])

  const secondsLeft = guestResendSecondsLeft(resendReadyAt, nowMs)

  const registrationExtras = useMemo(() => {
    if (!hasTypes || !selectedType) return {}
    return {
      ticketTypeId: selectedType.id,
      partySize: clampPartySize(partySize, selectedType.maxPartySize),
      ...(shownQuestions.length > 0 ? { answers: answerPayload(shownQuestions, answers) } : {}),
      consent: consentPayload(consent),
    }
  }, [answers, consent, hasTypes, partySize, selectedType, shownQuestions])

  const sendCode = useCallback(
    (name: string, contact: GuestContactPayload) => {
      if (sendingRef.current) return
      sendingRef.current = true
      setSendingCode(true)
      setLocalErrorKey(null)
      const seq = sendSeqRef.current
      const stale = () => sendSeqRef.current !== seq
      verify.reset()
      void (async () => {
        try {
          let token = ""
          try {
            token = getTurnstileToken
              ? await getTurnstileToken(GUEST_RSVP_TURNSTILE_ACTION)
              : ""
          } catch {
            token = ""
          }
          if (stale()) return
          if (token.length === 0) {
            setLocalErrorKey("error.turnstile")
            return
          }
          try {
            const res = await request.mutateAsync({
              name,
              ...contact,
              ...registrationExtras,
              turnstileToken: token,
              website: "",
            })
            if (stale()) return
            setSentTo(contact)
            setCode("")
            setExhausted(false)
            setSmsBlocked(false)
            const sentAt = Date.now()
            setNowMs(sentAt)
            setResendReadyAt(guestResendReadyAt(sentAt, res.resendAfterSec))
            setStep("code")
          } catch (err) {
            if (stale()) return
            if (guestSmsUnavailable(contact.channel, appErrorFields(err))) {
              setSmsBlocked(true)
              setForm((prev) => ({ ...prev, channel: "email", phone: "" }))
            }
          }
        } finally {
          if (!stale()) settleSend()
        }
      })()
    },
    [getTurnstileToken, registrationExtras, request, settleSend, verify],
  )

  const submitForm = useCallback(() => {
    const name = guestNameValue(form.name)
    const contact = guestContactPayload(form)
    if (name === null || contact === null || sendPending) return
    if (hasTypes) {
      const missing = missingRequired(shownQuestions, answers)
      if (missing.length > 0) {
        setInvalidQuestions(new Set(missing))
        setLocalErrorKey("error.questions_required")
        return
      }
      if (!consentAccepted(consent)) {
        setLocalErrorKey("error.consent_required")
        return
      }
    }
    setLocalErrorKey(null)
    sendCode(name, contact)
  }, [answers, consent, form, hasTypes, sendPending, sendCode, shownQuestions])

  const onResend = useCallback(() => {
    const name = guestNameValue(form.name)
    if (name === null || sentTo === null || sendPending || secondsLeft > 0) return
    sendCode(name, sentTo)
  }, [form.name, sentTo, sendPending, secondsLeft, sendCode])

  const runVerify = useCallback(
    (value: string) => {
      if (sentTo === null || value.length !== GUEST_RSVP_CODE_LENGTH || verify.isPending) return
      setLocalErrorKey(null)
      settleSend()
      request.reset()
      verify.mutate(
        { ...sentTo, ...registrationExtras, code: value },
        {
          onSuccess: () => {
            setStep("success")
            const name = guestNameValue(form.name)
            if (name !== null) onSignedUp?.(name)
          },
          onError: (err) => {
            if (guestAttemptsExhausted(appErrorFields(err))) setExhausted(true)
          },
        },
      )
    },
    [sentTo, verify, request, registrationExtras, settleSend, form.name, onSignedUp],
  )

  const submitCode = useCallback(() => runVerify(code), [runVerify, code])

  const startOver = useCallback(() => {
    setStep("form")
    setCode("")
    setExhausted(false)
    setResendReadyAt(null)
    setLocalErrorKey(null)
    verify.reset()
  }, [verify])

  const errorText = (() => {
    if (localErrorKey !== null) return t(localErrorKey)
    if (step === "form" && request.isError && !smsBlocked) {
      return t(guestRequestErrorKey(appErrorCode(request.error), appErrorFields(request.error)))
    }
    if (step === "code") {
      if (request.isError) return t(guestRequestErrorKey(appErrorCode(request.error), appErrorFields(request.error)))
      if (verify.isError) {
        return t(guestVerifyErrorKey(appErrorCode(verify.error), appErrorFields(verify.error)))
      }
    }
    return null
  })()

  const commitHandlers: Record<GuestRsvpCommit, () => void> = {
    submitForm,
    submitCode,
    startOver,
    close: onClose,
  }
  const commitKind = guestRsvpCommitFor(step, exhausted)
  const commit = commitKind === null ? undefined : commitHandlers[commitKind]

  const contactLabel =
    sentTo === null
      ? ""
      : sentTo.channel === "email"
        ? sentTo.email
        : formatGuestPhone(sentTo.phone)

  const actions = ((): React.ReactNode => {
    if (step === "form") {
      // The sign-in sheet's code step: one full-width Send code; the sheet's own close is the way out.
      return (
        <Button
          label={t("form.submit")}
          onPress={submitForm}
          loading={sendPending}
          disabled={!canSubmitGuestForm(form, sendPending)}
          style={FULL_WIDTH}
        />
      )
    }
    if (step === "code") {
      return (
        <>
          <Button variant="secondary" label={t("code.back")} onPress={startOver} size="compact" />
          {exhausted ? (
            <Button label={t("code.start_over")} onPress={startOver} />
          ) : (
            <Button
              label={t("code.submit")}
              onPress={submitCode}
              loading={verify.isPending}
              disabled={code.length !== GUEST_RSVP_CODE_LENGTH || verify.isPending}
            />
          )}
        </>
      )
    }
    return <Button label={t("success.done")} onPress={onClose} />
  })()

  return (
    <ModalCardSheet
      visible={visible}
      onClose={onClose}
      onCommit={commit}
      title={step === "success" ? t("success.title") : t("title")}
      dismissLabel={t("dismiss_a11y")}
      backdropDismissDisabled={sendPending}
      error={errorText}
      actions={actions}
    >
      {step === "form" ? (
        <>
          <Text variant="body" color={th.colors.text2}>
            {t("form.caption")}
          </Text>
          {hasSlots ? (
            <Text variant="footnote" color={th.colors.text2}>
              {t("form.slot_note")}
            </Text>
          ) : null}

          {hasTypes ? (
            <>
              <Text variant="footnoteStrong">{t("form.ticket_label")}</Text>
              <TicketTypePicker
                ticketTypes={types}
                selectedId={ticketTypeId}
                onSelect={(next) => {
                  setTicketTypeId(next)
                  setInvalidQuestions(new Set())
                  setLocalErrorKey(null)
                }}
                disabled={sendPending}
              />
              {selectedType ? (
                <PartySizeStepper
                  value={partySize}
                  max={selectedType.maxPartySize}
                  onChange={setPartySize}
                  disabled={sendPending}
                />
              ) : null}
            </>
          ) : null}

          <TextField
            label={t("form.name_label")}
            value={form.name}
            onChangeText={(next) => setForm((prev) => ({ ...prev, name: next.slice(0, MAX_GUEST_NAME) }))}
            editable={!sendPending}
            maxLength={MAX_GUEST_NAME}
            helper={t("form.name_helper")}
            accessibilityLabel={t("form.name_a11y")}
            autoCapitalize="words"
            autoCorrect={false}
            autoComplete="name"
          />

          {guestSmsEnabled === true ? (
            <SegmentedControl
              label={t("form.channel_label")}
              options={CHANNELS.filter((channel) => channel === "email" || smsOffered).map((channel) => ({
                key: channel,
                label: channel === "email" ? t("form.channel_email") : t("form.channel_sms"),
              }))}
              selected={form.channel}
              onSelect={(channel) => setForm((prev) => ({ ...prev, channel: channel as GuestContactChannel }))}
              disabled={sendPending}
            />
          ) : null}

          {smsBlocked ? (
            <View style={styles.notice} accessibilityRole="alert">
              <Icon icon={iconMap.Info} size="sm" color={th.colors.text2} />
              <Text variant="footnote" style={styles.noticeText}>{t("form.sms_unavailable")}</Text>
            </View>
          ) : null}

          {form.channel === "email" ? (
            <TextField
              label={t("form.email_label")}
              value={form.email}
              onChangeText={(next) => setForm((prev) => ({ ...prev, email: next.slice(0, EMAIL_MAX_LENGTH) }))}
              editable={!sendPending}
              maxLength={EMAIL_MAX_LENGTH}
              helper={t("form.email_helper")}
              accessibilityLabel={t("form.email_label")}
              keyboardType="email-address"
              textContentType="emailAddress"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect={false}
            />
          ) : (
            <TextField
              label={t("form.phone_label")}
              value={formatGuestPhone(form.phone)}
              onChangeText={(next) => setForm((prev) => ({ ...prev, phone: next }))}
              editable={!sendPending}
              helper={t("form.sms_consent")}
              accessibilityLabel={t("form.phone_label")}
              keyboardType="phone-pad"
              textContentType="telephoneNumber"
              autoCorrect={false}
            />
          )}

          {hasTypes ? (
            <>
              <RegistrationQuestions
                questions={shownQuestions}
                answers={answers}
                onChange={(questionId, value: EventAnswerValue) => {
                  setAnswers((prev) => ({ ...prev, [questionId]: value }))
                  setInvalidQuestions((prev) => {
                    if (!prev.has(questionId)) return prev
                    const nextSet = new Set(prev)
                    nextSet.delete(questionId)
                    return nextSet
                  })
                }}
                invalid={invalidQuestions}
                disabled={sendPending}
              />
              <ConsentChecks
                value={consent}
                onChange={setConsent}
                showSms={form.channel === "sms"}
                disabled={sendPending}
              />
            </>
          ) : null}
        </>
      ) : null}

      {step === "code" ? (
        <>
          <Text variant="body" color={th.colors.text2}>
            {sentTo?.channel === "sms"
              ? t("code.caption_sms", { contact: contactLabel })
              : t("code.caption_email", { contact: contactLabel })}
          </Text>
          <SegmentedCodeInput
            value={code}
            onChangeText={setCode}
            length={GUEST_RSVP_CODE_LENGTH}
            editable={!verify.isPending && !exhausted}
            onComplete={runVerify}
          />
          <Button
            variant="tertiary"
            size="compact"
            edge="start"
            label={secondsLeft > 0 ? t("code.resend_wait", { seconds: secondsLeft }) : t("code.resend")}
            accessibilityLabel={t("code.resend_a11y")}
            onPress={onResend}
            disabled={secondsLeft > 0 || sendPending}
            style={styles.resend}
          />
        </>
      ) : null}

      {step === "success" ? (
        <>
          <Text variant="body" color={th.colors.text2}>
            {sentTo?.channel === "sms"
              ? t("success.body_sms", { contact: contactLabel })
              : t("success.body_email", { contact: contactLabel })}
          </Text>
        </>
      ) : null}
    </ModalCardSheet>
  )
}

const useStyles = makeThemedStyles((t) => ({
  notice: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: t.space["2"],
  },
  noticeText: {
    flex: 1,
    color: t.colors.text2,
  },
  resend: {
    alignSelf: "flex-start",
  },
}))

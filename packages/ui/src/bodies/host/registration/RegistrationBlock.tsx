import React, { useCallback, useEffect, useMemo, useState } from "react"
import { View } from "react-native"
import { TextField } from "../../../primitives/TextField"
import type { CleanupDTO, EventAnswerValue, EventQuestionDTO } from "@civfix/contract"
import { ACCESS_CODE_MAX, appErrorCode } from "@civfix/contract"
import {
  answerPayload,
  clampPartySize,
  hasEventEnded,
  missingRequired,
  registerOutcomeKey,
  sortedTicketTypes,
  visibleQuestions,
  type AnswerMap,
} from "@civfix/contract/host"
import { makeThemedStyles } from "../../../theme"
import { Text } from "../../../typography"
import { Button } from "../../../primitives/Button"
import { useToast } from "../../../primitives/toastContext"
import { SectionHeader } from "../../../primitives/SectionHeader"
import { useAuthState, useNow, useRequireAuth } from "../../../data"
import { randomId } from "../../../data/randomId"
import {
  useEventQuestions,
  useJoinEventWaitlist,
  useRegisterForEvent,
} from "../../../data/hooks/host"
import { useT } from "../../../i18n"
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
import { WaitlistJoinCard } from "./WaitlistJoinCard"
import { seedAnswers } from "./questionModel"
import { registerErrorKey, registrationSurface, resolveTicketTypeId } from "./registrationModel"

const NO_QUESTIONS: readonly EventQuestionDTO[] = []

export interface RegistrationBlockProps {
  cleanup: CleanupDTO
  onGuestRegister?: (() => void) | undefined
}

export function RegistrationBlock({ cleanup, onGuestRegister }: RegistrationBlockProps) {
  const styles = useStyles()
  const { t } = useT("host-ticket")
  const toast = useToast()
  const requireAuth = useRequireAuth()
  const { isAuthenticated, isPending: authPending } = useAuthState()

  const now = useNow()
  const ticketTypes = useMemo(() => sortedTicketTypes(cleanup.ticketTypes), [cleanup.ticketTypes])
  const surface = registrationSurface({
    status: cleanup.status,
    ended: hasEventEnded(cleanup, now),
    ticketTypes,
    registrationState: cleanup.registrationState,
    myRegistration: cleanup.myRegistration,
  })

  const [pickedTypeId, setPickedTypeId] = useState<string | null>(null)
  const [partySize, setPartySize] = useState(1)
  const [accessCode, setAccessCode] = useState("")
  const [answers, setAnswers] = useState<AnswerMap>({})
  const [consent, setConsent] = useState<ConsentState>(EMPTY_CONSENT)
  const [invalidQuestions, setInvalidQuestions] = useState<ReadonlySet<string>>(() => new Set())
  const [idempotencyKey, setIdempotencyKey] = useState(() => randomId())
  const [errorText, setErrorText] = useState<string | null>(null)

  const ticketTypeId = resolveTicketTypeId(ticketTypes, pickedTypeId)
  const selectedType = useMemo(
    () => ticketTypes.find((type) => type.id === ticketTypeId) ?? null,
    [ticketTypes, ticketTypeId],
  )

  const showsForm = surface === "form" || surface === "cancelled"
  const questions = useEventQuestions(cleanup.id, { enabled: showsForm })
  const questionList = questions.data ?? NO_QUESTIONS
  const shown = useMemo(
    () => visibleQuestions(questionList, ticketTypeId, answers),
    [questionList, ticketTypeId, answers],
  )

  const register = useRegisterForEvent(cleanup.id)
  const joinWaitlist = useJoinEventWaitlist(cleanup.id)

  const onAnswerChange = useCallback((questionId: string, value: EventAnswerValue) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }))
    setInvalidQuestions((prev) => {
      if (!prev.has(questionId)) return prev
      const next = new Set(prev)
      next.delete(questionId)
      return next
    })
  }, [])

  const onSelectType = useCallback(
    (nextId: string) => {
      setPickedTypeId(nextId)
      setInvalidQuestions(new Set())
      setErrorText(null)
      const next = ticketTypes.find((type) => type.id === nextId)
      if (next) setPartySize((size) => clampPartySize(size, next.maxPartySize))
    },
    [ticketTypes],
  )

  useEffect(() => {
    setAnswers((prev) => seedAnswers(prev, questionList))
  }, [questionList])

  const submit = useCallback(() => {
    if (!selectedType) return
    setErrorText(null)
    const missing = missingRequired(shown, answers)
    if (missing.length > 0) {
      setInvalidQuestions(new Set(missing))
      setErrorText(t("questions.required_summary"))
      return
    }
    if (!consentAccepted(consent)) {
      setErrorText(t("consent.required_error"))
      return
    }
    const needsCode = selectedType.visibility === "access_code"
    if (needsCode && accessCode.trim().length === 0) {
      setErrorText(t("outcome.access_code_required"))
      return
    }
    register.mutate(
      {
        idempotencyKey,
        ticketTypeId: selectedType.id,
        partySize: clampPartySize(partySize, selectedType.maxPartySize),
        ...(needsCode ? { accessCode: accessCode.trim() } : {}),
        ...(shown.length > 0 ? { answers: answerPayload(shown, answers) } : {}),
        consent: consentPayload(consent),
        joinWaitlistIfFull: selectedType.waitlistEnabled,
      },
      {
        onSuccess: (res) => {
          const key = registerOutcomeKey(res.outcome)
          if (key) {
            setErrorText(t(key))
            if (res.outcome === "answers_invalid" && res.fields) {
              setInvalidQuestions(new Set(Object.keys(res.fields)))
            }
            return
          }
          setIdempotencyKey(randomId())
          toast.show(
            res.outcome === "waitlisted" ? t("toast.waitlisted") : t("toast.registered"),
            { variant: "success" },
          )
        },
        onError: (err) => setErrorText(t(registerErrorKey(appErrorCode(err)))),
      },
    )
  }, [
    accessCode,
    answers,
    consent,
    idempotencyKey,
    partySize,
    register,
    selectedType,
    shown,
    t,
    toast,
  ])

  const onPressRegister = useCallback(() => {
    if (!isAuthenticated && !authPending && onGuestRegister) {
      onGuestRegister()
      return
    }
    requireAuth(submit, { next: `/cleanups/${cleanup.id}` })
  }, [authPending, cleanup.id, isAuthenticated, onGuestRegister, requireAuth, submit])

  if (surface === "hidden") return null

  // A registration that holds spots (or waits for them) is answered by the event page itself: the status
  // under the title, View ticket beside the chat, and Leave event in the title menu.
  if (surface === "registered" || surface === "waitlisted") return null

  if (surface === "closed" || surface === "not_yet_open") {
    return (
      <View style={styles.form}>
        <SectionHeader title={surface === "closed" ? t("state.closed_title") : t("state.not_yet_open_title")} />
        <Text variant="body" style={styles.mineMeta}>
          {surface === "closed" ? t("state.closed_body") : t("state.not_yet_open_body")}
        </Text>
      </View>
    )
  }

  if (surface === "waitlist") {
    const waitlistType = ticketTypes.find((type) => type.waitlistEnabled) ?? null
    return (
      <WaitlistJoinCard
        pending={joinWaitlist.isPending}
        error={errorText}
        onJoin={() => {
          if (!waitlistType) return
          requireAuth(
            () =>
              joinWaitlist.mutate(
                { ticketTypeId: waitlistType.id, partySize },
                {
                  onSuccess: () => toast.show(t("toast.waitlisted"), { variant: "success" }),
                  onError: (err) => setErrorText(t(registerErrorKey(appErrorCode(err)))),
                },
              ),
            { next: `/cleanups/${cleanup.id}` },
          )
        }}
      />
    )
  }

  return (
    <View style={styles.form}>
      {surface === "cancelled" ? (
        <View>
          <SectionHeader title={t("mine.cancelled_title")} />
          <Text variant="body" style={styles.mineMeta}>{t("mine.cancelled_body")}</Text>
        </View>
      ) : (
        <SectionHeader title={t("form.heading")} style={styles.formHeader} />
      )}

      <TicketTypePicker
        ticketTypes={ticketTypes}
        selectedId={ticketTypeId}
        onSelect={onSelectType}
        disabled={register.isPending}
      />

      {selectedType && selectedType.visibility === "access_code" ? (
        <TextField
          label={t("form.access_code_label")}
          value={accessCode}
          onChangeText={setAccessCode}
          editable={!register.isPending}
          maxLength={ACCESS_CODE_MAX}
          autoCapitalize="characters"
          autoCorrect={false}
          helper={t("form.access_code_helper")}
        />
      ) : null}

      {selectedType ? (
        <PartySizeStepper
          value={partySize}
          max={selectedType.maxPartySize}
          onChange={setPartySize}
          disabled={register.isPending}
        />
      ) : null}

      {questions.isLoading ? (
        <Text variant="footnote" style={styles.mineMeta}>{t("questions.loading")}</Text>
      ) : questions.isError ? (
        <Text variant="footnote" style={styles.error} accessibilityRole="alert">
          {t("questions.error")}
        </Text>
      ) : (
        <RegistrationQuestions
          questions={shown}
          answers={answers}
          onChange={onAnswerChange}
          invalid={invalidQuestions}
          disabled={register.isPending}
        />
      )}

      <ConsentChecks value={consent} onChange={setConsent} disabled={register.isPending} />

      {errorText ? (
        <Text variant="footnote" style={styles.error} accessibilityRole="alert">
          {errorText}
        </Text>
      ) : null}

      <Button
        label={t("form.submit")}
        onPress={onPressRegister}
        loading={register.isPending}
        disabled={selectedType === null}
      />
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  form: {
    gap: t.space["4"],
  },
  // The header's own 8 below plus the form's 16 gap would float it away from its first field.
  formHeader: {
    marginBottom: -t.space["2"],
  },
  mineMeta: {
    color: t.colors.text2,
  },
  error: {
    color: t.colors.danger,
  },
}))

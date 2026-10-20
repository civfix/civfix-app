"use client"

import * as React from "react"
import { Check, Loader2, Minus, Plus } from "lucide-react"
import type { PublicEventPageDTO } from "@civfix/contract"

import { Trans, useT } from "@civfix/ui/i18n"
import type { Translate } from "@civfix/ui/i18n"

import { TURNSTILE_SITEKEY } from "@/lib/turnstile"
import { useUiStore } from "@/store/ui-store"

import { QuestionField } from "./registration-question-field"
import { useRegistrationFlow, type RegistrationFlow } from "./use-registration-flow"

const ERROR_ID = "signup-widget-error"

interface RegistrationWidgetProps {
  page: PublicEventPageDTO
  initialAccessCode: string | null
}

/**
 * The sign-up form of the public page and every state it can be in. Each state is a heading that says
 * where the visitor stands, one line of what happens next, and at most one action, drawn on the page
 * itself: no card, shadow or tint around it.
 */
export function RegistrationWidget({ page, initialAccessCode }: RegistrationWidgetProps) {
  const { t } = useT("web-signup")
  const flow = useRegistrationFlow(page, initialAccessCode)

  // The page's facts already state a closed window in their status line; this section keeps its own name
  // and says only what follows from it, so the state is not announced twice.
  if (flow.windowState === "cancelled") {
    return <WidgetNotice title={t("form.title_register")}>{t("widget.cancelled_body")}</WidgetNotice>
  }
  if (flow.windowState === "closed") {
    return <WidgetNotice title={t("form.title_register")}>{t("widget.closed_body")}</WidgetNotice>
  }
  if (flow.windowState === "not_yet_open") {
    return <WidgetNotice title={t("form.title_register")}>{t("widget.not_yet_open_body")}</WidgetNotice>
  }

  if (flow.step.kind === "registered") {
    return (
      <WidgetNotice title={t(flow.step.messageKey)} live>
        {flow.isAuthenticated
          ? t("widget.registered_body_member")
          : t("widget.registered_body_guest", { email: flow.guestEmail.trim() })}
      </WidgetNotice>
    )
  }
  if (flow.step.kind === "waitlisted") {
    return (
      <WidgetNotice title={t("widget.waitlisted_title")} live>
        {t("widget.waitlisted_body")}
      </WidgetNotice>
    )
  }

  const errorMessage = flow.errorKey ? (
    <p className="signup-error" role="alert" id={ERROR_ID}>
      {t(flow.errorKey)}
    </p>
  ) : null

  if (flow.step.kind === "code") {
    return <GuestCodeStep flow={flow} t={t} errorMessage={errorMessage} />
  }
  if (flow.soldOut) {
    return <FullNotice flow={flow} t={t} errorMessage={errorMessage} />
  }
  return <RegistrationForm flow={flow} t={t} errorMessage={errorMessage} />
}

interface StepProps {
  flow: RegistrationFlow
  t: Translate
  errorMessage: React.ReactNode
}

function GuestCodeStep({ flow, t, errorMessage }: StepProps) {
  const { busy, otp, resendAfter } = flow
  return (
    <section className="signup-widget" aria-labelledby="signup-widget-heading">
      <h2 id="signup-widget-heading">{t("code.title")}</h2>
      <p className="signup-lede">{t("code.sent", { email: flow.guestEmail.trim() })}</p>
      <div className="signup-field">
        <label htmlFor="signup-otp">{t("code.label")}</label>
        <input
          id="signup-otp"
          className="signup-code"
          inputMode="numeric"
          autoComplete="one-time-code"
          value={otp}
          disabled={busy}
          aria-describedby={flow.errorKey ? ERROR_ID : undefined}
          onChange={(event) => flow.setOtp(event.target.value)}
        />
      </div>
      {errorMessage}
      <button
        type="button"
        className="signup-button"
        data-variant="primary"
        data-wide="true"
        disabled={busy || otp.trim().length === 0}
        onClick={() => {
          void flow.verifyGuestCode()
        }}
      >
        <BusySpinner busy={busy} />
        {t("code.submit")}
      </button>
      <div className="signup-links">
        <button
          type="button"
          className="signup-button"
          data-variant="tertiary"
          disabled={busy || resendAfter > 0}
          onClick={() => {
            void flow.requestGuestCode()
          }}
        >
          {resendAfter > 0 ? t("code.resend_wait", { count: resendAfter }) : t("code.resend")}
        </button>
        <button type="button" className="signup-button" data-variant="tertiary" disabled={busy} onClick={flow.backToForm}>
          {t("code.change_email")}
        </button>
      </div>
    </section>
  )
}

/** A full event: no form to fill in, only the waitlist for a member, or the reason a guest cannot join it. */
function FullNotice({ flow, t, errorMessage }: StepProps) {
  // Signing in on this page turns the same section into Join the waitlist, so the way on stays here.
  const openAuthModal = useUiStore((store) => store.openAuthModal)
  const body = !flow.waitlistOffered
    ? t("form.full_none")
    : flow.guestWaitlistBlocked
      ? t("form.full_guest")
      : t("form.full_waitlist")
  return (
    <section className="signup-widget" aria-labelledby="signup-widget-heading">
      <h2 id="signup-widget-heading">{t("form.title_register")}</h2>
      <p className="signup-lede">{body}</p>
      {errorMessage}
      {flow.canWaitlist ? (
        <button
          type="button"
          className="signup-button"
          data-variant="primary"
          data-wide="true"
          disabled={flow.busy}
          onClick={() => {
            void flow.joinWaitlist()
          }}
        >
          <BusySpinner busy={flow.busy} />
          {t("form.join_waitlist")}
        </button>
      ) : flow.guestWaitlistBlocked ? (
        <button type="button" className="signup-button" data-variant="secondary" onClick={openAuthModal}>
          {t("form.sign_in_to_waitlist")}
        </button>
      ) : null}
    </section>
  )
}

function RegistrationForm({ flow, t, errorMessage }: StepProps) {
  const { busy, isAuthenticated, showErrors, termsAccepted } = flow
  return (
    <section className="signup-widget" aria-labelledby="signup-widget-heading">
      <h2 id="signup-widget-heading">{t("form.title_register")}</h2>

      {flow.tickets.length > 1 ? <TicketPicker flow={flow} t={t} /> : null}

      {flow.maxParty > 1 ? (
        <div className="signup-field signup-party">
          <div className="signup-party-labels">
            <span id="signup-party-label" className="signup-party-label">
              {t("form.party_label")}
            </span>
            <p className="signup-hint" id="signup-party-hint">
              {t("form.party_hint", { count: flow.maxParty })}
            </p>
          </div>
          {/* The app's stepper (PartySizeStepper): a count is stepped, not typed. */}
          <div className="signup-stepper" role="group" aria-labelledby="signup-party-label" aria-describedby="signup-party-hint">
            <button
              type="button"
              className="signup-step"
              aria-label={t("form.party_fewer")}
              disabled={busy || flow.partySize <= 1}
              onClick={() => flow.setPartyInput(String(flow.partySize - 1))}
            >
              <Minus aria-hidden className="signup-step-glyph" />
            </button>
            <output className="signup-step-value" aria-live="polite" aria-label={t("form.party_value", { count: flow.partySize })}>
              {flow.partySize}
            </output>
            <button
              type="button"
              className="signup-step"
              aria-label={t("form.party_more")}
              disabled={busy || flow.partySize >= flow.maxParty}
              onClick={() => flow.setPartyInput(String(flow.partySize + 1))}
            >
              <Plus aria-hidden className="signup-step-glyph" />
            </button>
          </div>
        </div>
      ) : null}

      {flow.needsAccessCode ? (
        <div className="signup-field">
          <label htmlFor="signup-access-code">{t("form.access_code_label")}</label>
          <input
            id="signup-access-code"
            value={flow.accessCode}
            disabled={busy}
            aria-required="true"
            aria-describedby="signup-access-code-hint"
            onChange={(event) => flow.setAccessCode(event.target.value)}
          />
          <p className="signup-hint" id="signup-access-code-hint">
            {t("form.access_code_hint")}
          </p>
        </div>
      ) : null}

      {isAuthenticated ? null : <GuestIdentityFields flow={flow} t={t} />}

      {flow.visibleQuestions.map((question) => (
        <QuestionField
          key={question.id}
          question={question}
          value={flow.answers[question.id]}
          invalid={showErrors && flow.missing.includes(question.id)}
          errorId={flow.errorKey ? ERROR_ID : undefined}
          disabled={busy}
          onChange={(next) => flow.setAnswer(question.id, next)}
        />
      ))}

      <div className="signup-check">
        <input
          id="signup-terms"
          type="checkbox"
          checked={termsAccepted}
          disabled={busy}
          aria-required="true"
          aria-invalid={showErrors && !termsAccepted ? true : undefined}
          onChange={(event) => flow.setTermsAccepted(event.target.checked)}
        />
        <label htmlFor="signup-terms">
          <Trans
            t={t}
            i18nKey="form.terms"
            components={[
              <a key="terms" href="/legal/terms" rel="noreferrer noopener" target="_blank" />,
              <a key="privacy" href="/legal/privacy" rel="noreferrer noopener" target="_blank" />,
            ]}
          />
        </label>
      </div>

      <div className="signup-check">
        <input
          id="signup-host-contact"
          type="checkbox"
          checked={flow.hostContactOptIn}
          disabled={busy}
          onChange={(event) => flow.setHostContactOptIn(event.target.checked)}
        />
        <label htmlFor="signup-host-contact">{t("form.host_contact")}</label>
      </div>

      {errorMessage}

      <button
        type="button"
        className="signup-button"
        data-variant="primary"
        data-wide="true"
        disabled={busy}
        onClick={() => {
          void (isAuthenticated ? flow.registerAsMember() : flow.requestGuestCode())
        }}
      >
        <BusySpinner busy={busy} />
        {t("form.register")}
      </button>

      {isAuthenticated || TURNSTILE_SITEKEY ? null : (
        <p className="signup-hint">{t("form.guest_unavailable_hint")}</p>
      )}
    </section>
  )
}

function TicketPicker({ flow, t }: { flow: RegistrationFlow; t: Translate }) {
  return (
    <fieldset className="signup-field">
      <legend>{t("form.ticket_legend")}</legend>
      <div className="signup-choices">
        {flow.tickets.map((option) => {
          const status = option.soldOut ? t("form.ticket_sold_out") : null
          const sub = [status, option.description?.trim() || null].filter(Boolean).join(" · ")
          return (
            <label key={option.id} className="signup-choice" data-disabled={String(option.soldOut)}>
              <input
                type="radio"
                name="signup-ticket"
                value={option.id}
                checked={flow.ticketTypeId === option.id}
                disabled={flow.busy || option.soldOut}
                onChange={() => flow.chooseTicket(option.id)}
              />
              <span className="signup-choice-text">
                <span className="signup-choice-name">
                  {option.requiresAccessCode ? t("form.ticket_with_code", { name: option.name }) : option.name}
                </span>
                {sub ? <span className="signup-choice-sub">{sub}</span> : null}
              </span>
              {/* RadioOptionRow's ink check at the trailing edge; the native radio stays for keyboard and AT. */}
              <Check aria-hidden className="signup-choice-check" />
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

function GuestIdentityFields({ flow, t }: { flow: RegistrationFlow; t: Translate }) {
  return (
    <>
      <div className="signup-field">
        <label htmlFor="signup-name">{t("form.name_label")}</label>
        <input
          id="signup-name"
          autoComplete="name"
          value={flow.guestName}
          disabled={flow.busy}
          aria-required="true"
          aria-describedby="signup-name-hint"
          onChange={(event) => flow.setGuestName(event.target.value)}
        />
        <p className="signup-hint" id="signup-name-hint">
          {t("form.name_hint")}
        </p>
      </div>
      <div className="signup-field">
        <label htmlFor="signup-email">{t("form.email_label")}</label>
        <input
          id="signup-email"
          type="email"
          autoComplete="email"
          value={flow.guestEmail}
          disabled={flow.busy}
          aria-required="true"
          aria-describedby="signup-email-hint"
          onChange={(event) => flow.setGuestEmail(event.target.value)}
        />
        <p className="signup-hint" id="signup-email-hint">
          {t("form.email_hint")}
        </p>
      </div>
    </>
  )
}

// The trailing space is part of the button label and renders whether or not the spinner does.
function BusySpinner({ busy }: { busy: boolean }) {
  return (
    <>
      {busy ? <Loader2 aria-hidden="true" className="signup-spin" size={16} /> : null}{" "}
    </>
  )
}

function WidgetNotice({ title, live, children }: { title: string; live?: boolean; children?: React.ReactNode }) {
  return (
    <section className="signup-widget" role={live ? "status" : undefined}>
      <h2>{title}</h2>
      {children ? <p className="signup-lede">{children}</p> : null}
    </section>
  )
}

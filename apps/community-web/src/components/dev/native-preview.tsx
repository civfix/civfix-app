"use client"

import * as React from "react"
import { ScrollView, View } from "react-native"
import {
  BrandAboutCard,
  FirstRunActions,
  FirstRunFields,
  NotFoundBody,
  OTP_ATTEMPTS_START,
  ScreenHeader,
  SignInChoices,
  SignInCodeStep,
  SignInEmailStep,
  Text,
  signInTitle,
  useFirstRunForm,
  useTheme,
} from "@civfix/ui"
import { useT } from "@civfix/ui/i18n"

/** A notched phone's status bar, standing in for the native safe-area inset the web has no value for. */
const STATUS_BAR = 47
const noop = () => {}

function Page({ children, back = true }: { children: React.ReactNode; back?: boolean }) {
  const th = useTheme()
  return (
    <View style={{ flex: 1, minHeight: "100vh" as unknown as number, backgroundColor: th.colors.bg, paddingTop: STATUS_BAR }}>
      <View style={{ paddingHorizontal: th.space["4"] }}>
        {back ? <ScreenHeader title="" onBack={noop} backLabel="Back" /> : null}
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: th.space["4"], paddingTop: th.space["2"] }}>
        {children}
      </ScrollView>
    </View>
  )
}

function Title({ children }: { children: string }) {
  const th = useTheme()
  return (
    <Text variant="title1" accessibilityRole="header" style={{ marginBottom: th.space["3"] }}>
      {children}
    </Text>
  )
}

function SignIn({ step }: { step: "choices" | "email" }) {
  const { t } = useT("auth")
  const [email, setEmail] = React.useState(step === "email" ? "neighbor@example.com" : "")
  return (
    <Page>
      <Title>{signInTitle(t, step)}</Title>
      {step === "choices" ? (
        <SignInChoices onApple={noop} onGoogle={noop} onEmail={noop} />
      ) : (
        <SignInEmailStep email={email} onEmailChange={setEmail} onSubmit={noop} submitting={false} />
      )}
    </Page>
  )
}

function Code({ failed }: { failed: boolean }) {
  const { t } = useT("auth")
  const [code, setCode] = React.useState(failed ? "" : "482")
  return (
    <Page>
      <Title>{signInTitle(t, "code")}</Title>
      <SignInCodeStep
        email="neighbor@example.com"
        code={code}
        onCodeChange={setCode}
        onVerify={noop}
        verifying={false}
        error={failed ? t("code.wrong") : null}
        attempts={failed ? { attempts: 1, locked: false } : OTP_ATTEMPTS_START}
        resendIn={24}
        resending={false}
        onResend={noop}
        onChangeEmail={noop}
      />
    </Page>
  )
}

function FirstRun() {
  const { t } = useT("first-run")
  const th = useTheme()
  const form = useFirstRunForm({ id: "11111111-1111-4111-8111-111111111111", displayName: "Jo Ramirez" })
  return (
    <View style={{ flex: 1, minHeight: "100vh" as unknown as number, backgroundColor: th.colors.bg, paddingTop: STATUS_BAR + th.space["5"] }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: th.space["4"], paddingBottom: th.space["8"] }}>
        <Text variant="title1" accessibilityRole="header" style={{ marginBottom: th.space["4"] }}>
          {t("title")}
        </Text>
        <FirstRunFields form={form} />
      </ScrollView>
      <View
        style={{
          paddingHorizontal: th.space["4"],
          paddingTop: th.space["3"],
          paddingBottom: th.space["8"],
          borderTopWidth: 1,
          borderTopColor: th.colors.separator,
        }}
      >
        <FirstRunActions form={form} onSignOut={noop} />
      </View>
    </View>
  )
}

export default function NativePreview() {
  const screen = typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("screen") ?? ""
  switch (screen) {
    case "sign-in":
      return <SignIn step="choices" />
    case "sign-in-email":
      return <SignIn step="email" />
    case "otp":
      return <Code failed={false} />
    case "otp-error":
      return <Code failed />
    case "first-run":
      return <FirstRun />
    case "not-found":
      return <NotFoundBody onHome={noop} topInset={STATUS_BAR} />
    case "about":
      return (
        <View style={{ flex: 1, minHeight: "100vh" as unknown as number }}>
          <BrandAboutCard onClose={noop} />
        </View>
      )
    default:
      return <Text variant="body">Unknown screen: {screen}</Text>
  }
}

import React, { useState } from "react"
import { View, StyleSheet, ActivityIndicator } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { makeThemedStyles, space, useTheme } from "@/theme"
import {
  IosKeyboardAvoidingView,
  PLAIN_SCROLL_HOST,
  Text,
  makeKeyboardAwareScrollHost,
  signInTitle,
} from "@civfix/ui"
import { useT } from "@civfix/ui/i18n"
import { BootConnectivityNotice } from "@/components/BootConnectivity"
import { useBootGate } from "@/hooks/useBootGate"
import { LoadingSplash } from "@/components/LoadingSplash"
import { AuthOptions } from "@/components/AuthOptions"
import { ScreenHeader } from "@/components/ui/ScreenHeader"
import { useSignInProviders } from "@/hooks/useAuthFlow"

const { ScrollView: AuthScrollView } = makeKeyboardAwareScrollHost(PLAIN_SCROLL_HOST)

/**
 * The pushed sign-in screen: the same steps and words as the web sheet, as a full-screen page with the
 * platform back. The email step is a step of this screen, so back returns to the choices first.
 */
function SignInScreen() {
  const { t } = useT("auth")
  const th = useTheme()
  const styles = useStyles()
  const insets = useSafeAreaInsets()
  const { ready, enabled } = useSignInProviders()
  const unreachable = useBootGate().showNotice
  const [step, setStep] = useState<"choices" | "email">("choices")

  return (
    <IosKeyboardAvoidingView style={styles.root}>
      <ScreenHeader onBack={step === "email" ? () => setStep("choices") : undefined} />
      <AuthScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space["8"] }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text variant="title1" accessibilityRole="header" style={styles.title}>
          {signInTitle(t, step)}
        </Text>
        {unreachable ? (
          <View style={styles.connectivity}>
            <BootConnectivityNotice />
          </View>
        ) : null}
        {ready || unreachable ? (
          <AuthOptions step={step} onStepChange={setStep} enabled={enabled} />
        ) : (
          <View style={styles.optionsLoading}>
            <ActivityIndicator color={th.colors.action} />
          </View>
        )}
      </AuthScrollView>
    </IosKeyboardAvoidingView>
  )
}

export function AuthGate({ mode }: { mode: "loading" | "welcome" }) {
  if (mode === "loading") return <LoadingSplash />
  return <SignInScreen />
}

const useStyles = makeThemedStyles((t) => ({
  root: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: t.colors.bg,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["2"],
  },
  title: {
    marginBottom: t.space["3"],
  },
  connectivity: {
    marginBottom: t.space["4"],
  },
  optionsLoading: {
    minHeight: 240,
    alignItems: "center",
    justifyContent: "center",
  },
}))

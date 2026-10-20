import React from "react"
import { View, StyleSheet } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { makeThemedStyles, space } from "@/theme"
import {
  FirstRunActions,
  FirstRunFields,
  IosKeyboardAvoidingView,
  KeyboardPinnedFooter,
  KeyboardPinnedSurface,
  PLAIN_SCROLL_HOST,
  Text,
  makeKeyboardAwareScrollHost,
  useFirstRunForm,
  type FirstRunUser,
} from "@civfix/ui"
import { useT } from "@civfix/ui/i18n"
import { useAuthStore } from "@/store/authStore"

const { ScrollView: FirstRunScrollView } = makeKeyboardAwareScrollHost(PLAIN_SCROLL_HOST)

export function FirstRunGate() {
  const status = useAuthStore((s) => s.status)
  const user = useAuthStore((s) => s.user)
  if (status !== "authed" || !user || user.profileComplete !== false) return null
  return <FirstRunPage user={user} />
}

/** The shared first-run fields as a full-screen page, with the action pinned above the keyboard. */
function FirstRunPage({ user }: { user: FirstRunUser }) {
  const { t } = useT("first-run")
  const styles = useStyles()
  const insets = useSafeAreaInsets()
  const signOut = useAuthStore((s) => s.signOut)
  const form = useFirstRunForm(user)

  return (
    <View style={styles.overlay}>
      <IosKeyboardAvoidingView style={styles.root}>
        <KeyboardPinnedSurface>
          <FirstRunScrollView
            contentContainerStyle={[styles.scroll, { paddingTop: insets.top + space["5"] }]}
            keyboardShouldPersistTaps="handled"
          >
            <Text variant="title1" accessibilityRole="header" style={styles.title}>
              {t("title")}
            </Text>
            <FirstRunFields form={form} />
          </FirstRunScrollView>
          <KeyboardPinnedFooter style={styles.footer} safeAreaBottom={insets.bottom}>
            <FirstRunActions form={form} onSignOut={() => void signOut()} />
          </KeyboardPinnedFooter>
        </KeyboardPinnedSurface>
      </IosKeyboardAvoidingView>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: t.colors.bg,
    zIndex: 50,
    elevation: 50,
  },
  root: { flex: 1, backgroundColor: t.colors.bg },
  scroll: {
    paddingHorizontal: t.space["4"],
    paddingBottom: t.space["8"],
  },
  title: {
    marginBottom: t.space["4"],
  },
  footer: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["3"],
    paddingBottom: t.space["3"],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: t.colors.separator,
    backgroundColor: t.colors.bg,
  },
}))

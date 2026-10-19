import React from "react"
import { View } from "react-native"
import { useRouter } from "expo-router"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { ScreenHeader as SharedScreenHeader } from "@civfix/ui"
import { useT } from "@civfix/ui/i18n"
import { makeThemedStyles } from "@/theme"

export interface ScreenHeaderProps {
  title?: string
  closeIcon?: boolean
  onBack?: () => void
}

/** A full-screen native route (auth, scan, camera): the shared toolbar under the status bar. */
export function ScreenHeader({ title, closeIcon = false, onBack }: ScreenHeaderProps) {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { t } = useT("mobile-a11y")
  const styles = useStyles()

  const handleBack = () => {
    if (onBack) return onBack()
    if (router.canGoBack()) router.back()
    else router.replace("/")
  }

  return (
    <View style={[styles.header, { paddingTop: insets.top }]}>
      <SharedScreenHeader
        title={title ?? ""}
        onBack={handleBack}
        backLabel={closeIcon ? t("button_close") : t("button_back")}
        leading={closeIcon ? "close" : "back"}
      />
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  header: {
    paddingHorizontal: t.space["4"],
    paddingBottom: t.space["1"],
    backgroundColor: t.colors.bg,
  },
}))

/**
 * The 404 for an app link to a path the app has no screen for (an unknown `civfix://` path reaches here;
 * unknown civfix.org links still go home). The same shared body as community-web's 404.
 */
import React, { useCallback } from "react"
import { useRouter } from "expo-router"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { NotFoundBody, useNavStore } from "@civfix/ui"
import { goToMap } from "@/lib/goHome"

export default function NotFoundScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const home = useCallback(() => goToMap(router, useNavStore.getState()), [router])
  return <NotFoundBody onHome={home} onBack={router.canGoBack() ? router.back : undefined} topInset={insets.top} />
}

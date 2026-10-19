import React, { useEffect } from "react"
import { Platform } from "react-native"
import { useTheme } from "../theme"
import { Text } from "../typography"
import { announce } from "../announce"

/**
 * A step's failure, said once: the web reads an inserted `alert`, while native needs an explicit
 * announcement because a live region there would be spoken a second time on Android.
 */
export function ErrorLine({ message }: { message: string }) {
  const th = useTheme()
  useEffect(() => {
    if (Platform.OS !== "web") announce(message)
  }, [message])
  return (
    <Text variant="footnote" color={th.colors.danger} accessibilityRole={Platform.OS === "web" ? "alert" : undefined}>
      {message}
    </Text>
  )
}

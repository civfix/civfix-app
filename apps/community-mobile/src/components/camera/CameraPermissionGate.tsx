import React from "react"
import { Linking, View } from "react-native"
import { Button, Icon, Text, iconMap } from "@civfix/ui"
import { makeThemedStyles, useTheme } from "@/theme"

export interface CameraPermissionGateCopy {
  title: string
  body: string
  continueLabel: string
  openSettingsLabel: string
}

export interface CameraPermissionGateProps {
  denied: boolean
  /**
   * The person already said no: the system will not ask again, so Settings is the one way forward and
   * becomes the primary action (a first ask leads with Allow camera instead).
   */
  blocked?: boolean
  copy: CameraPermissionGateCopy
  onRequestPermission: () => void
  secondaryAction?: React.ReactNode
}

export function CameraPermissionGate({
  denied,
  blocked = false,
  copy,
  onRequestPermission,
  secondaryAction,
}: CameraPermissionGateProps): React.JSX.Element {
  const th = useTheme()
  const styles = useStyles()

  // A permission request is not an error: a quiet glyph in the app's own icon set, no red, no tile.
  return (
    <View style={styles.gate}>
      <Icon icon={denied ? iconMap.Camera : iconMap.AlertCircle} size="lg" color={th.colors.text2} />
      <Text variant="title2" style={styles.gateTitle}>
        {copy.title}
      </Text>
      <Text variant="body" color={th.colors.text2} style={styles.gateBody}>
        {copy.body}
      </Text>
      {denied && !blocked ? (
        <Button label={copy.continueLabel} onPress={onRequestPermission} style={styles.gateBtn} />
      ) : null}
      {denied && blocked ? (
        <Button label={copy.openSettingsLabel} onPress={() => void Linking.openSettings()} style={styles.gateBtn} />
      ) : null}
      {secondaryAction}
      {denied && !blocked ? (
        <Button
          variant="tertiary"
          label={copy.openSettingsLabel}
          onPress={() => void Linking.openSettings()}
          style={styles.settingsLink}
        />
      ) : null}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  gate: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: t.space["6"],
    backgroundColor: t.colors.bg,
  },
  gateTitle: { marginTop: t.space["4"], marginBottom: t.space["2"], textAlign: "center" },
  gateBody: { textAlign: "center", marginBottom: t.space["5"] },
  gateBtn: { width: "100%" },
  settingsLink: { marginTop: t.space["3"] },
}))

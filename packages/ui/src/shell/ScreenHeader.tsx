import React from "react"
import { Platform, View, type StyleProp, type ViewStyle } from "react-native"
import { headingLevel, makeThemedStyles, MIN_TOUCH_TARGET } from "../theme"
import { Text, iconMap } from "../typography"
import { IconButton } from "../primitives/IconButton"
import { HEADER_GLYPH_SIZE } from "../primitives/headerControls"

// iOS centres an inline navigation title; Android and the web start-align it.
const CENTRED_TITLE = Platform.OS === "ios"

export interface BackButtonProps {
  onPress: () => void
  accessibilityLabel: string
  kind?: "back" | "close"
  /** Over the map or a photo the glyph needs its own surface circle; everywhere else it is bare. */
  overlay?: boolean
}

/** The one back affordance: a bare chevron (or close cross) on a 44pt box, never labelled on native. */
export function BackButton({ onPress, accessibilityLabel, kind = "back", overlay = false }: BackButtonProps) {
  return (
    <IconButton
      icon={kind === "close" ? iconMap.Close : iconMap.ChevronLeft}
      glyph={HEADER_GLYPH_SIZE}
      surface={overlay ? "overlay" : "plain"}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
    />
  )
}

export interface ScreenHeaderProps {
  title: string
  onBack?: () => void
  backLabel?: string
  leading?: "back" | "close"
  /** At most two icon buttons; the slot keeps its width when empty so a centred title stays centred. */
  trailing?: React.ReactNode
  /** `heading` announces the title as the page's level-1 heading; `label` keeps it a plain label. */
  titleRole?: "heading" | "label"
  titleProps?: object
  style?: StyleProp<ViewStyle>
}

/**
 * The detail toolbar for every pushed screen and sheet: 44pt row, leading back, title3 title, up to two
 * trailing icon buttons. One component so the back affordance, title style and action placement cannot
 * drift between screens.
 */
export function ScreenHeader({
  title,
  onBack,
  backLabel,
  leading = "back",
  trailing,
  titleRole = "heading",
  titleProps,
  style,
}: ScreenHeaderProps) {
  const styles = useStyles()
  const hasBack = !!onBack && !!backLabel
  return (
    <View style={[styles.row, style]}>
      <View style={[styles.side, hasBack ? styles.sideLead : null, CENTRED_TITLE ? styles.sideFixed : null]}>
        {hasBack ? <BackButton onPress={onBack} accessibilityLabel={backLabel} kind={leading} /> : null}
      </View>
      <Text
        variant="title3"
        numberOfLines={1}
        style={[styles.title, CENTRED_TITLE ? styles.titleCentred : null, !hasBack ? styles.titleFlush : null]}
        {...(titleRole === "heading" ? { accessibilityRole: "header" as const, ...headingLevel(1) } : null)}
        {...titleProps}
      >
        {title}
      </Text>
      <View style={[styles.side, styles.sideEnd, trailing ? styles.sideTrail : null, CENTRED_TITLE ? styles.sideFixed : null]}>
        {trailing}
      </View>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: MIN_TOUCH_TARGET,
    gap: t.space["1"],
  },
  side: {
    flexDirection: "row",
    alignItems: "center",
  },
  sideEnd: {
    justifyContent: "flex-end",
  },
  // The 44pt box is wider than the glyph, so the box overhangs the gutter and the glyph lines up with it.
  sideLead: {
    marginLeft: -t.space["3"],
  },
  sideTrail: {
    marginRight: -t.space["3"],
  },
  sideFixed: {
    minWidth: MIN_TOUCH_TARGET * 2,
  },
  title: {
    flex: 1,
    minWidth: 0,
  },
  titleCentred: {
    textAlign: "center",
  },
  titleFlush: {
    marginLeft: t.space["1"],
  },
}))

import React, { useEffect, useState } from "react"
import { View, Pressable, TextInput } from "react-native"
import { focusRingProps, space, useTheme, webCursor, webHover, webInputReset, webTransition } from "../theme"
import { Icon, iconMap, type LucideIcon } from "../typography"
import { Avatar } from "../primitives"
import { useT } from "../i18n"
import type { SearchHeaderProps } from "./SearchHeader.types"
import { useSearchHeaderStyles } from "./SearchHeader.styles"
import { useSearchBarStore } from "./searchBarStore"
import { useKeyboardAnchor } from "./useKeyboardAnchor.web"
import { BarGlass } from "./TabBar.shared"

const WEB_DOCK_REST_OFFSET = space["3"] + 10

function SearchPill({
  value,
  placeholder,
  mode,
  onChangeText,
  onFocus,
  onBlur,
  docked = false,
}: Pick<SearchHeaderProps, "value" | "placeholder" | "mode" | "onChangeText" | "onFocus"> & {
  onBlur?: () => void
  docked?: boolean
}) {
  const styles = useSearchHeaderStyles()
  const th = useTheme()
  const [focused, setFocused] = useState(false)
  const field = (
    <>
      <Icon icon={iconMap.Search} size="md" color={th.colors.text3} />
      <TextInput
        value={value}
        placeholder={placeholder}
        placeholderTextColor={th.colors.text3}
        style={[styles.input, webInputReset]}
        returnKeyType="search"
        onChangeText={onChangeText}
        onFocus={() => {
          setFocused(true)
          onFocus()
        }}
        onBlur={() => {
          setFocused(false)
          onBlur?.()
        }}
      />
      {mode === "people" ? <Icon icon={iconMap.Users} size="md" color={th.colors.text3} /> : null}
    </>
  )
  // The browser's own outline drew a box inside the capsule; the focus ring belongs to the capsule, the
  // shape a person sees as the field.
  if (!docked) return <View style={[styles.search, focused ? styles.focused : null]}>{field}</View>
  return (
    <View style={[styles.dockedSearch, th.shadows.overlay, focused ? styles.focused : null]}>
      <BarGlass />
      <View style={styles.dockedSearchContent}>{field}</View>
    </View>
  )
}

function DockButton({ icon, label, onPress }: { icon: LucideIcon; label: string; onPress: () => void }) {
  const styles = useSearchHeaderStyles()
  const th = useTheme()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      {...focusRingProps}
      style={(state) => [
        styles.dockButton,
        th.shadows.overlay,
        webCursor(),
        webTransition,
        webHover(state) ? styles.buttonHovered : null,
        state.pressed ? styles.buttonPressed : null,
      ]}
    >
      <BarGlass />
      <View style={styles.dockIcon}>
        <Icon icon={icon} size="md" color={th.colors.text2} />
      </View>
    </Pressable>
  )
}

function DockedSearchBar(props: SearchHeaderProps) {
  const styles = useSearchHeaderStyles()
  const { t } = useT("common-search")
  const [focused, setFocused] = useState(false)
  const setPinned = useSearchBarStore((s) => s.setPinned)
  const pinned = focused || props.value.trim().length > 0
  useEffect(() => {
    setPinned(pinned)
  }, [pinned, setPinned])
  useEffect(() => () => setPinned(false), [setPinned])
  const anchor = useKeyboardAnchor({ enabled: focused, restOffset: WEB_DOCK_REST_OFFSET })
  return (
    <View style={[styles.dockedRow, anchor.liftStyle]}>
      {props.onHome ? <DockButton icon={iconMap.Home} label={t("a11y.home")} onPress={props.onHome} /> : null}
      <SearchPill
        docked
        value={props.value}
        placeholder={props.placeholder}
        mode={props.mode}
        onChangeText={props.onChangeText}
        onFocus={() => {
          setFocused(true)
          props.onFocus()
        }}
        onBlur={() => setFocused(false)}
      />
      {props.onClear ? <DockButton icon={iconMap.Close} label={t("a11y.clear")} onPress={props.onClear} /> : null}
    </View>
  )
}

export function SearchHeader(props: SearchHeaderProps) {
  const styles = useSearchHeaderStyles()
  const th = useTheme()
  const { t } = useT("common-search")
  if (props.docked) return <DockedSearchBar {...props} />

  const { value, placeholder, mode, onChangeText, onFocus, userName, userPhotoUrl, onOpenProfile, onSignIn } = props
  return (
    <View style={styles.row}>
      <SearchPill value={value} placeholder={placeholder} mode={mode} onChangeText={onChangeText} onFocus={onFocus} />
      {onSignIn ? (
        <Pressable
          onPress={onSignIn}
          accessibilityRole="button"
          accessibilityLabel={t("a11y.sign_in")}
          hitSlop={8}
          {...focusRingProps}
          style={(state) => [
            styles.signIn,
            webCursor(),
            webTransition,
            webHover(state) ? styles.buttonHovered : null,
            state.pressed ? styles.buttonPressed : null,
          ]}
        >
          <Icon icon={iconMap.LogIn} size="md" color={th.colors.text} />
        </Pressable>
      ) : userName ? (
        <Pressable
          onPress={onOpenProfile}
          accessibilityRole="button"
          accessibilityLabel={t("a11y.open_profile")}
          hitSlop={8}
          {...focusRingProps}
          style={(state) => [
            webCursor(),
            webTransition,
            webHover(state) ? styles.buttonHovered : null,
            state.pressed ? styles.buttonPressed : null,
          ]}
        >
          <Avatar name={userName} photoUrl={userPhotoUrl ?? null} size={32} />
        </Pressable>
      ) : null}
    </View>
  )
}

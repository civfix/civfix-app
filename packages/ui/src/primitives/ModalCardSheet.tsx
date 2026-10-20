import React, { useContext, useEffect, useRef } from "react"
import {
  Animated,
  Modal,
  View,
  ScrollView,
  Pressable,
  StyleSheet,
  Platform,
  type StyleProp,
  type ViewStyle,
} from "react-native"
import { SafeAreaInsetsContext } from "react-native-safe-area-context"
import {
  makeThemedStyles,
  motion,
  useTheme,
  webScrimProps,
  useLayoutMode,
  type Theme,
} from "../theme"
import { Text } from "../typography"
import { announce } from "../announce"
import { IosKeyboardAvoidingView } from "../shell/IosKeyboardAvoidingView"
import { makeKeyboardAwareScrollHost } from "../shell/KeyboardAwareScroll"
import { PLAIN_SCROLL_HOST, ScrollHostProvider } from "../shell/ScrollHost"
import { useKeyboardReserve } from "../shell/useKeyboardReserve"
import { BackButton } from "../shell/ScreenHeader"
import { menuScrimStyle, useMenuMotion, type MenuMotionRecipes } from "./menuMotion"
import { ToastOutlet } from "./Toast"
import { useModalClosed } from "./useModalClosed"

const MODAL_SCROLL_HOST = makeKeyboardAwareScrollHost(PLAIN_SCROLL_HOST, {
  reserveKeyboardPadding: false,
})

const CARD_RECIPES: MenuMotionRecipes = { enter: motion.sheetMove, exit: motion.sheetDismiss }

export function useDialogWebKeys({
  visible,
  onCommit,
  onClose,
}: {
  visible: boolean
  onCommit?: () => void
  onClose: () => void
}): void {
  const handlersRef = useRef({ onCommit, onClose })
  handlersRef.current = { onCommit, onClose }

  useEffect(() => {
    if (!visible || Platform.OS !== "web" || typeof document === "undefined") return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault()
        handlersRef.current.onCommit?.()
      } else if (event.key === "Escape") {
        event.preventDefault()
        handlersRef.current.onClose()
      }
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [visible])
}

export interface ModalCardSheetProps {
  visible: boolean
  onClose: () => void
  onCommit?: () => void
  onClosed?: () => void
  title: string
  dismissLabel: string
  backdropDismissDisabled?: boolean
  error?: string | null
  actions: React.ReactNode
  bodyLayout?: "scroll" | "fill"
  bodyContentStyle?: StyleProp<ViewStyle>
  cardStyle?: StyleProp<ViewStyle>
  fullBleed?: boolean
  /** A step back inside the sheet (a multi-step flow), drawn as the shared chevron before the title. */
  onBack?: () => void
  backLabel?: string
  /** The close cross: shown by default only full-bleed, where there is no backdrop to tap. */
  closeButton?: boolean
  /**
   * Where the desktop dialog sits. A multi-step flow passes "top" so its title stays put while the steps
   * change height; a centred dialog would move it on every step.
   */
  dialogAnchor?: "center" | "top"
  children: React.ReactNode
}

export function ModalCardSheet({
  visible,
  onClose,
  onCommit,
  onClosed,
  title,
  dismissLabel,
  backdropDismissDisabled = false,
  error,
  actions,
  bodyLayout = "scroll",
  bodyContentStyle,
  cardStyle,
  fullBleed = false,
  onBack,
  backLabel,
  closeButton = fullBleed,
  dialogAnchor = "center",
  children,
}: ModalCardSheetProps) {
  const styles = useStyles()
  const t = useTheme()
  const insets = useContext(SafeAreaInsetsContext)
  const kbReserve = useKeyboardReserve({ enabled: visible })
  // On a phone the card is a bottom sheet: a centred dialog is a desktop container.
  const asSheet = useLayoutMode() === "compact" && !fullBleed
  useDialogWebKeys({ visible, onCommit, onClose })
  const cardMotion = useMenuMotion({ visible, recipes: CARD_RECIPES })
  const { rendered } = cardMotion
  const onDismiss = useModalClosed(rendered, onClosed)

  // iOS VoiceOver does not speak a newly mounted alert; web and Android announce it from its role/live region.
  useEffect(() => {
    if (visible && error && Platform.OS === "ios") announce(error)
  }, [visible, error])

  return (
    <Modal
      visible={rendered}
      transparent
      animationType="none"
      onRequestClose={onClose}
      onDismiss={onDismiss}
    >
      <Animated.View
        style={[styles.root, menuScrimStyle(cardMotion)]}
        pointerEvents={cardMotion.exiting ? "none" : "auto"}
      >
        <Pressable
          style={styles.backdrop}
          accessibilityRole="button"
          accessibilityLabel={dismissLabel}
          accessibilityState={{ disabled: backdropDismissDisabled }}
          onPress={backdropDismissDisabled ? undefined : onClose}
          {...webScrimProps}
        />
        <IosKeyboardAvoidingView
          style={[
            styles.avoider,
            asSheet ? styles.avoiderSheet : dialogAnchor === "top" ? styles.avoiderTop : null,
            fullBleed ? styles.avoiderFull : null,
            kbReserve > 0 ? { paddingBottom: (fullBleed ? 0 : t.space["4"]) + kbReserve } : null,
          ]}
        >
          <View
            style={[
              styles.card,
              asSheet ? [styles.cardSheet, { paddingBottom: (insets?.bottom ?? 0) + t.space["4"] }] : null,
              fullBleed ? styles.cardFull : null,
              cardStyle,
            ]}
          >
            <View
              style={[
                styles.header,
                fullBleed ? styles.headerFull : null,
                fullBleed ? { paddingTop: (insets?.top ?? 0) + t.space["2"] } : null,
              ]}
            >
              {onBack && backLabel ? (
                <View style={styles.backSlot}>
                  <BackButton onPress={onBack} accessibilityLabel={backLabel} />
                </View>
              ) : null}
              <Text variant="title3" style={styles.title} numberOfLines={1} accessibilityRole="header">
                {title}
              </Text>
              {closeButton && !backdropDismissDisabled ? (
                <View style={styles.closeSlot}>
                  <BackButton kind="close" onPress={onClose} accessibilityLabel={dismissLabel} />
                </View>
              ) : null}
            </View>

            {bodyLayout === "fill" ? (
              <View style={[styles.bodyFill, bodyContentStyle]}>
                <ScrollHostProvider value={MODAL_SCROLL_HOST}>{children}</ScrollHostProvider>
              </View>
            ) : (
              <ScrollView
                style={styles.bodyScroll}
                contentContainerStyle={[styles.bodyContent, bodyContentStyle]}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {children}
              </ScrollView>
            )}

            {error ? (
              <Text
                variant="caption"
                color={t.colors.danger}
                accessibilityRole="alert"
                accessibilityLiveRegion="polite"
                style={fullBleed ? styles.errorFull : null}
              >
                {error}
              </Text>
            ) : null}

            {actions ? (
              <View
                style={[
                  styles.actions,
                  fullBleed ? styles.actionsFull : null,
                  fullBleed ? { paddingBottom: (insets?.bottom ?? 0) + t.space["3"] } : null,
                ]}
              >
                {actions}
              </View>
            ) : null}
          </View>
        </IosKeyboardAvoidingView>
      </Animated.View>
      {visible ? <ToastOutlet /> : null}
    </Modal>
  )
}

export function modalSheetInputStyle(t: Theme) {
  return {
    paddingHorizontal: t.space["3"],
    paddingVertical: t.space["2"],
    borderRadius: t.radius.lg,
    backgroundColor: t.colors.fill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    ...t.type.body,
    color: t.colors.text,
  } as const
}

const useStyles = makeThemedStyles((t) => ({
  root: {
    flex: 1,
  },
  avoider: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: t.space["4"],
    pointerEvents: "box-none",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: t.colors.scrim,
  },
  bodyScroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  bodyContent: {
    gap: t.space["3"],
  },
  bodyFill: {
    flex: 1,
    minHeight: 0,
  },
  card: {
    width: "100%",
    maxWidth: 460,
    maxHeight: "100%",
    gap: t.space["3"],
    padding: t.space["4"],
    borderRadius: t.radius.xl,
    backgroundColor: t.colors.surface,
    ...t.shadows.overlay,
  },
  avoiderSheet: {
    padding: 0,
    justifyContent: "flex-end",
  },
  avoiderTop: {
    justifyContent: "flex-start",
    paddingTop: t.space["16"] + t.space["8"],
  },
  cardSheet: {
    maxWidth: "100%",
    maxHeight: "92%",
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["5"],
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["2"],
  },
  title: {
    flex: 1,
  },
  // The 44pt box overhangs the card padding so the chevron lines up with the content edge.
  backSlot: {
    marginLeft: -t.space["3"],
    marginVertical: -t.space["2"],
  },
  closeSlot: {
    marginRight: -t.space["3"],
    marginVertical: -t.space["2"],
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: t.space["2"],
  },
  avoiderFull: {
    padding: 0,
    alignItems: "stretch",
    justifyContent: "flex-start",
  },
  cardFull: {
    flex: 1,
    maxWidth: "100%",
    gap: 0,
    padding: 0,
    borderRadius: 0,
    borderWidth: 0,
  },
  headerFull: {
    paddingHorizontal: t.space["4"],
    paddingBottom: t.space["2"],
    backgroundColor: t.colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.colors.separator,
  },
  errorFull: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["2"],
  },
  actionsFull: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["3"],
    backgroundColor: t.colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: t.colors.separator,
  },
}))

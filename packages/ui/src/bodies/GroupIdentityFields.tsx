import React from "react"
import { View, Pressable, Image, StyleSheet } from "react-native"
import { makeThemedStyles, useTheme, focusRingProps } from "../theme"
import { Text, Icon, iconMap } from "../typography"
import { AVATAR_SIZE, TextField } from "../primitives"
import type { ComposerAttachments } from "../primitives/useComposerAttachments"
import { CHAT_GROUP_DESCRIPTION_MAX, CHAT_GROUP_NAME_MAX } from "@civfix/contract"

export interface GroupIdentityLabels {
  avatarA11y: string
  avatarClearA11y?: string
  nameLabel: string
  namePlaceholder: string
  descriptionLabel: string
  descriptionPlaceholder: string
}

export interface GroupIdentityFieldsProps {
  avatar: ComposerAttachments
  name: string
  onChangeName: (value: string) => void
  description: string
  onChangeDescription: (value: string) => void
  fallbackAvatarUrl?: string | null
  labels: GroupIdentityLabels
  variant?: "wizard" | "sheet"
  showDescription?: boolean
  /** One line under the name: what Create is waiting for. */
  nameHelper?: string | null
}

/**
 * Name and photo on one line (the photo is optional, so it is the smaller target beside the field that is
 * not), then the description. The photo well is a quiet disc with a camera glyph until a photo is chosen.
 */
export function GroupIdentityFields({
  avatar,
  name,
  onChangeName,
  description,
  onChangeDescription,
  fallbackAvatarUrl,
  labels,
  variant = "wizard",
  showDescription = true,
  nameHelper,
}: GroupIdentityFieldsProps) {
  const styles = useStyles()
  const th = useTheme()
  const picked = avatar.attachments[0] ?? null
  const isSheet = variant === "sheet"
  const showClear = !!picked && !!labels.avatarClearA11y

  return (
    <>
      <View style={styles.nameRow}>
        <View style={styles.avatarCol}>
          <Pressable
            onPress={() => void avatar.onAttach()}
            disabled={avatar.uploading}
            accessibilityRole="button"
            accessibilityLabel={labels.avatarA11y}
            {...focusRingProps}
            style={({ pressed }) => [
              styles.avatarCircle,
              picked || fallbackAvatarUrl ? styles.avatarCircleFramed : null,
              pressed ? styles.avatarPressed : null,
            ]}
          >
            {picked ? (
              <Image source={{ uri: picked.uri }} style={styles.avatarImage} resizeMode="cover" />
            ) : fallbackAvatarUrl ? (
              <Image source={{ uri: fallbackAvatarUrl }} style={styles.avatarImage} resizeMode="cover" />
            ) : (
              <Icon icon={iconMap.Camera} size="lg" color={th.colors.text2} />
            )}
          </Pressable>
          {(picked || fallbackAvatarUrl) && !showClear ? (
            // A chosen photo still says it can be changed.
            <View style={styles.changeBadge} pointerEvents="none" aria-hidden importantForAccessibility="no">
              <Icon icon={iconMap.Camera} size="sm" color={th.colors.text} />
            </View>
          ) : null}
          {showClear ? (
            <Pressable
              onPress={() => picked && avatar.removeAttachment(picked.id)}
              accessibilityRole="button"
              accessibilityLabel={labels.avatarClearA11y ?? ""}
              hitSlop={8}
              {...focusRingProps}
              style={({ pressed }) => [styles.avatarClear, pressed ? styles.clearPressed : null]}
            >
              <Icon icon={iconMap.Close} size="sm" color={th.colors.text2} />
            </Pressable>
          ) : null}
        </View>
        <TextField
          label={labels.nameLabel}
          placeholder={labels.namePlaceholder}
          value={name}
          onChangeText={onChangeName}
          maxLength={CHAT_GROUP_NAME_MAX}
          containerStyle={styles.nameField}
        />
      </View>
      {nameHelper ? (
        <Text variant="footnote" color={th.colors.text2} style={styles.nameHelper}>
          {nameHelper}
        </Text>
      ) : null}
      {avatar.attachError ? (
        <Text variant="footnote" color={th.colors.danger} style={styles.errorText} accessibilityRole="alert">
          {avatar.attachError}
        </Text>
      ) : null}
      {showDescription ? (
        <TextField
          label={labels.descriptionLabel}
          placeholder={labels.descriptionPlaceholder}
          value={description}
          onChangeText={onChangeDescription}
          maxLength={CHAT_GROUP_DESCRIPTION_MAX}
          multiline
          containerStyle={isSheet ? styles.fieldSheet : styles.field}
        />
      ) : null}
    </>
  )
}

const useStyles = makeThemedStyles((t) => ({
  nameRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: t.space["3"],
    marginBottom: t.space["3"],
  },
  avatarCol: {
    position: "relative",
  },
  avatarCircle: {
    width: AVATAR_SIZE.hero,
    height: AVATAR_SIZE.hero,
    borderRadius: t.radius.pill,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: t.colors.fill,
  },
  avatarCircleFramed: t.imageFrame,
  avatarPressed: {
    opacity: 0.8,
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  avatarClear: {
    position: "absolute",
    top: -t.space["1"],
    right: -t.space["1"],
    width: 24,
    height: 24,
    borderRadius: t.radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: t.colors.bg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.outline,
  },
  changeBadge: {
    position: "absolute",
    right: -t.space["1"],
    bottom: -t.space["1"],
    width: 24,
    height: 24,
    borderRadius: t.radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: t.colors.bg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.outline,
  },
  nameHelper: {
    marginTop: -t.space["2"],
    marginBottom: t.space["3"],
    marginLeft: AVATAR_SIZE.hero + t.space["3"],
  },
  clearPressed: {
    opacity: 0.6,
  },
  nameField: {
    flex: 1,
    minWidth: 0,
  },
  field: {
    marginBottom: t.space["3"],
  },
  fieldSheet: {
    marginBottom: t.space["1"],
  },
  errorText: {
    marginBottom: t.space["2"],
  },
}))

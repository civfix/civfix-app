import React from "react"
import { Pressable, View } from "react-native"
import type { TFunction } from "i18next"
import type { OrganizationDTO, PersonDTO } from "@civfix/contract"
import { a11yState, focusRingProps, makeThemedStyles, useTheme, webCursor, webHover, webTransition } from "../../theme"
import { Avatar } from "../../primitives"
import { PopoverMenu, usePopoverAnchor, type AnchorRect, type PopoverMenuItem } from "../../primitives/PopoverMenu"
import { Icon, Text, iconMap } from "../../typography"
import { POST_AVATAR } from "../post/postLayout"

/**
 * Who the post is from, drawn as its byline will read in the feed. For someone who can post for an
 * organization the byline is also the choice: it opens a menu of "you" and each org, so identity is chosen
 * where it is shown instead of in a second row of chips that repeats it.
 */
export function ComposerAuthorRow({
  postAsOrganization,
  organizations,
  onChangeOrganization,
  profile,
  disabled,
  t,
}: {
  postAsOrganization: OrganizationDTO | null
  organizations: readonly OrganizationDTO[]
  onChangeOrganization: (organizationId: string | null) => void
  profile: PersonDTO | undefined
  disabled: boolean
  t: TFunction
}) {
  const styles = useStyles()
  const th = useTheme()
  const [menuOpen, setMenuOpen] = React.useState(false)
  const [anchor, setAnchor] = React.useState<AnchorRect | null>(null)
  const trigger = usePopoverAnchor(setAnchor)
  const personalName = profile?.name ?? t("post_as.personal")
  const name = postAsOrganization?.name ?? personalName
  const choosable = organizations.length > 0

  const avatar = postAsOrganization ? (
    <Avatar
      name={postAsOrganization.name}
      seed={postAsOrganization.id}
      photoUrl={postAsOrganization.logoUrl ?? null}
      size={POST_AVATAR}
      style={styles.orgLogo}
    />
  ) : (
    <Avatar name={personalName} seed={profile?.id} photoUrl={profile?.avatarUrl} gradient={profile?.avatar ?? null} size={POST_AVATAR} />
  )

  if (!choosable) {
    return (
      <View style={styles.row}>
        {avatar}
        <Text variant="headline" numberOfLines={1} style={styles.name}>
          {name}
        </Text>
      </View>
    )
  }

  const items: PopoverMenuItem[] = [
    {
      key: "personal",
      label: personalName,
      ...(postAsOrganization == null ? { icon: "Check" as const } : {}),
      onPress: () => onChangeOrganization(null),
    },
    ...organizations.map((org) => ({
      key: org.id,
      label: org.name,
      ...(postAsOrganization?.id === org.id ? { icon: "Check" as const } : {}),
      onPress: () => onChangeOrganization(org.id),
    })),
  ]

  return (
    <>
      <Pressable
        ref={trigger.ref}
        onPress={() => {
          trigger.measure()
          setMenuOpen(true)
        }}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={t("post_as.a11y", { name })}
        accessibilityHint={t("post_as.group_a11y")}
        {...a11yState({ expanded: menuOpen })}
        {...focusRingProps}
        style={(state) => [
          styles.row,
          styles.choosable,
          webTransition,
          webCursor(disabled),
          webHover(state) || state.pressed ? styles.active : null,
        ]}
      >
        {avatar}
        <View style={styles.copy}>
          <Text variant="footnote" numberOfLines={1}>
            {t("post_as.label")}
          </Text>
          <Text variant="headline" numberOfLines={1}>
            {name}
          </Text>
        </View>
        <Icon icon={iconMap.ChevronDown} size="sm" color={th.colors.text2} />
      </Pressable>
      <PopoverMenu
        visible={menuOpen}
        anchorRect={anchor}
        align="left"
        items={items}
        accessibilityLabel={t("post_as.group_a11y")}
        onClose={() => setMenuOpen(false)}
      />
    </>
  )
}

const useStyles = makeThemedStyles((t) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
    alignSelf: "flex-start",
    maxWidth: "100%",
  },
  choosable: {
    paddingVertical: t.space["1"],
    paddingLeft: t.space["1"],
    paddingRight: t.space["3"],
    marginLeft: -t.space["1"],
    borderRadius: t.radius.pill,
  },
  active: {
    backgroundColor: t.colors.fill,
  },
  copy: {
    flexShrink: 1,
    minWidth: 0,
  },
  name: {
    flexShrink: 1,
  },
  orgLogo: {
    borderRadius: t.radius.sm,
  },
}))

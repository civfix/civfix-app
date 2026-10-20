import React, { useCallback, useMemo } from "react"
import { EventRowView } from "../EventRow"
import { View, Pressable, StyleSheet } from "react-native"
import type { OrganizationDTO } from "@civfix/contract"
import {
  focusRingProps,
  headingLevel,
  makeThemedStyles,
  MIN_TOUCH_TARGET,
  useLayoutMode,
  useTheme,
  webCursor,
  webHover,
  webTransition,
} from "../../theme"
import { Text, TextLink, Icon, iconMap } from "../../typography"
import {
  Avatar,
  DonateBlock,
  Markdown,
  Button,
  SocialLinksRow,
  presentSocialPlatforms,
  shareLink,
  useToast,
} from "../../primitives"
import { orgPagePath } from "../../primitives/externalUrls"
import { useOpenExternal } from "../../capabilities"
import {
  organizationEventRows,
  useOrganization,
  useOrganizationEvents,
  type OrganizationEventsWindow,
} from "../../data/hooks/orgs"
import { useLocale, useT } from "../../i18n"
import { useNavStore } from "../../nav/useNavStore"
import { useScrollHost } from "../../shell/ScrollHost"
import { HostBodyState } from "./HostBodyState"
import { formatHoursDisplay } from "../formatHours"
import { canOpenOrgManage } from "./orgManageModel"

function OrgHeader({ org, onShare }: { org: OrganizationDTO; onShare: () => void }) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("host-org")
  return (
    <View style={styles.header}>
      <Avatar name={org.name} seed={org.id} photoUrl={org.logoUrl ?? null} size={72} />
      <View style={styles.headerMeta}>
        <Text variant="title2" style={styles.name} numberOfLines={2}>
          {org.name}
        </Text>
        <Text variant="captionStrong" style={styles.slug}>{t("header.slug", { slug: org.slug })}</Text>
        {org.verifiedStatus === "verified" && org.verifiedKind ? (
          <Text variant="captionStrong" style={styles.verified}>{t(`enums:orgVerificationKind.${org.verifiedKind}`)}</Text>
        ) : null}
      </View>
      <Pressable
        onPress={onShare}
        accessibilityRole="button"
        accessibilityLabel={t("actions.share_a11y")}
        hitSlop={6}
        {...focusRingProps}
        style={({ pressed }) => [styles.headerBtn, pressed ? styles.headerBtnPressed : null]}
      >
        <Icon icon={iconMap.Share} size="md" color={th.colors.text} />
      </Pressable>
    </View>
  )
}

function OrgEventsSection({
  slug,
  when,
}: {
  slug: string
  when: OrganizationEventsWindow
}) {
  const styles = useStyles()
  const { t } = useT("host-org")
  const push = useNavStore((state) => state.push)
  const query = useOrganizationEvents(slug, when)
  const rows = useMemo(
    () => organizationEventRows(query.data?.pages),
    [query.data?.pages],
  )

  const body = query.isLoading ? (
    <Text variant="footnote" style={styles.muted}>{t("events.loading")}</Text>
  ) : query.isError ? (
    <Text variant="footnote" style={styles.muted}>{t("events.error")}</Text>
  ) : rows.length === 0 ? (
    <Text variant="footnote" style={styles.muted}>
      {when === "upcoming" ? t("events.empty_upcoming") : t("events.empty_past")}
    </Text>
  ) : (
    <>
      {rows.map((cleanup, index) => (
        <EventRowView
          key={cleanup.id}
          event={cleanup}
          showGoing
          divider={index < rows.length - 1}
          onPress={() => push({ kind: "cleanup", id: cleanup.id })}
        />
      ))}
      {query.hasNextPage ? (
        <TextLink
          variant="footnoteStrong"
          standalone
          disabled={query.isFetchingNextPage}
          onPress={() => {
            if (!query.isFetchingNextPage) void query.fetchNextPage()
          }}
          accessibilityLabel={
            when === "upcoming"
              ? t("events.load_more_upcoming_a11y")
              : t("events.load_more_past_a11y")
          }
        >
          {query.isFetchingNextPage ? t("events.loading_more") : t("events.load_more")}
        </TextLink>
      ) : null}
    </>
  )

  return (
    <View style={styles.section}>
      <Text variant="title3" style={styles.sectionTitle} accessibilityRole="header" {...headingLevel(2)}>
        {when === "upcoming" ? t("events.upcoming") : t("events.past")}
      </Text>
      {body}
    </View>
  )
}

export function OrgPageBody({ slug }: { slug: string }) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("host-org")
  const { locale } = useLocale()
  const { ScrollView } = useScrollHost()
  const toast = useToast()
  const openExternal = useOpenExternal()
  const compact = useLayoutMode() === "compact"

  const query = useOrganization(slug)
  const org = query.data ?? null

  const socials = useMemo(() => presentSocialPlatforms(org?.socialLinks), [org?.socialLinks])

  const websiteUrl =
    org?.websiteUrl && org.websiteUrl.startsWith("https://") ? org.websiteUrl : null

  const onShare = useCallback(() => {
    if (!org) return
    void shareLink({ title: org.name, path: orgPagePath(org.slug) }).then((result) => {
      if (result !== "copied") return
      toast.show(t("common-share:button.copied"), { variant: "success" })
    })
  }, [org, t, toast])

  const openUrl = useCallback(
    (url: string) => {
      void openExternal?.open(url)
    },
    [openExternal],
  )

  if (query.isLoading) {
    return (
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <Text variant="footnote" style={styles.muted}>{t("state.loading")}</Text>
      </ScrollView>
    )
  }

  if (query.isError || !org) {
    return <HostBodyState state="error" t={t} />
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <OrgHeader org={org} onShare={onShare} />

      {canOpenOrgManage(org) ? (
        <View style={styles.manageRow}>
          <Button variant="secondary"
            size={compact ? "regular" : "compact"}
            icon={iconMap.Settings}
            label={t("manage.action")}
            accessibilityLabel={t("manage.action_a11y", { name: org.name })}
            onPress={() => useNavStore.getState().push({ kind: "org-manage", slug: org.slug })}
            {...(compact ? { style: styles.manageBlock } : {})}
          />
        </View>
      ) : null}

      {org.description ? (
        <View style={styles.section}>
          <Markdown source={org.description} />
        </View>
      ) : null}

      {websiteUrl || socials.length > 0 ? (
        <View style={styles.links}>
          {websiteUrl ? (
            <Pressable
              onPress={() => openUrl(websiteUrl)}
              accessibilityRole="link"
              accessibilityLabel={t("links.website_a11y")}
              {...focusRingProps}
              style={(state) => [
                styles.linkChip,
                webTransition,
                webCursor(),
                webHover(state) ? styles.linkChipHovered : null,
              ]}
            >
              <Icon icon={iconMap.Globe} size="sm" color={th.colors.text2} />
              <Text variant="captionStrong" style={styles.linkText}>{t("links.website")}</Text>
            </Pressable>
          ) : null}
          <SocialLinksRow links={org.socialLinks} />
        </View>
      ) : null}

      <View style={styles.statsRow}>
        {org.eventCount != null ? (
          <Text variant="footnoteStrong" style={styles.stat}>{t("stats.events", { count: org.eventCount })}</Text>
        ) : null}
        {org.memberCount != null ? (
          <Text variant="footnoteStrong" style={styles.stat}>{t("stats.members", { count: org.memberCount })}</Text>
        ) : null}
        {org.volunteerHours != null && org.volunteerHours > 0 ? (
          <Text variant="footnoteStrong" style={styles.stat}>
            {t("stats.hours", { hours: formatHoursDisplay(org.volunteerHours, locale) })}
          </Text>
        ) : null}
        {org.volunteerCount != null && org.volunteerCount > 0 ? (
          <Text variant="footnoteStrong" style={styles.stat}>{t("stats.volunteers", { count: org.volunteerCount })}</Text>
        ) : null}
      </View>

      <DonateBlock url={org.donationUrl} ownerName={org.name} />

      <OrgEventsSection slug={slug} when="upcoming" />
      <OrgEventsSection slug={slug} when="past" />
    </ScrollView>
  )
}

const SHARE_BUTTON_SIZE = 36

const useStyles = makeThemedStyles((t) => ({
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: t.space["4"],
    paddingTop: t.space["3"],
    paddingBottom: t.space["10"],
    gap: t.space["4"],
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["3"],
  },
  headerMeta: {
    flex: 1,
    minWidth: 0,
  },
  headerBtn: {
    width: SHARE_BUTTON_SIZE,
    height: SHARE_BUTTON_SIZE,
    borderRadius: t.radius.pill,
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: t.colors.fill,
  },
  headerBtnPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.94 }],
  },
  name: {
    flexShrink: 1,
    color: t.colors.text,
  },
  slug: {
    color: t.colors.text3,
    marginTop: t.space.hair,
  },
  verified: {
    color: t.colors.success,
    marginTop: t.space.hair,
  },
  section: {
    gap: t.space["2"],
  },
  manageRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  manageBlock: {
    flex: 1,
  },
  sectionTitle: {
    color: t.colors.text,
  },
  links: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: t.space["2"],
  },
  linkChip: {
    minHeight: MIN_TOUCH_TARGET,
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["1"],
    paddingHorizontal: t.space["3"],
    borderRadius: t.radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.separator,
    backgroundColor: t.colors.surface,
  },
  linkChipHovered: {
    backgroundColor: t.colors.fill,
  },
  linkText: {
    color: t.colors.text2,
  },
  statsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: t.space["4"],
  },
  stat: {
    color: t.colors.text2,
  },
  muted: {
    color: t.colors.text3,
  },
}))

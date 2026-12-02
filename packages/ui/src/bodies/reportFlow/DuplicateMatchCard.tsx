import { useState } from "react"
import { Image, Pressable, StyleSheet, View } from "react-native"
import {
  categoryColor,
  focusRingProps,
  makeThemedStyles,
  useTheme,
  wash,
  webTransition,
} from "../../theme"
import { Icon, Text, iconMap } from "../../typography"
import { CATEGORY_ICONS, MetaDot } from "../../primitives"
import { useT } from "../../i18n"
import type { NearbyReportRow } from "../linkReportsModel"
import { duplicateDistance } from "./duplicateModel"
import { MeTooButton } from "../reportDetail/MeTooButton"
import { reportCountsLine } from "../reportCountsLine"
import { reportKindLabelKey } from "../../report/categoryLabel"

// A banner, not a gallery frame: a second card has to start above the fold on a phone.
const CARD_MEDIA_ASPECT = 2.4

function useMatchText({ pin, distanceM }: NearbyReportRow) {
  const { t } = useT("report-wizard")
  const d = duplicateDistance(distanceM)
  const kind = t(reportKindLabelKey(pin.category, pin.type))
  return {
    kind,
    title: pin.title?.trim() || kind,
    distance:
      d.key === "close"
        ? t("wizard.duplicate.distance_close")
        : t("wizard.duplicate.distance_about", { meters: d.meters }),
    count: reportCountsLine(t, pin),
  }
}

/** One match on the Possible duplicate screen, with "I see this too" as a full-width button closing the card. */
export function DuplicateMatchCard({
  row,
  width,
  onOpen,
  onMeToo,
  meTooBusy = false,
  meTooDisabled = false,
}: {
  row: NearbyReportRow
  width: number | undefined
  onOpen: (row: NearbyReportRow) => void
  /** Absent for a guest, who gets no "I see this too". */
  onMeToo?: ((row: NearbyReportRow) => void) | undefined
  meTooBusy?: boolean
  meTooDisabled?: boolean
}) {
  const styles = useStyles()
  const th = useTheme()
  const { t } = useT("report-wizard")
  const text = useMatchText(row)
  const { pin } = row
  const cat = categoryColor(pin.category, th.scheme)
  // The vote button is a sibling of the open target, never inside it: react-native-web renders Pressable as a
  // `<button>`, and a nested button is invalid DOM. The card chrome lives on the wrapper so hover still
  // outlines the whole card.
  const [hovered, setHovered] = useState(false)
  return (
    <View
      style={[
        styles.card,
        width !== undefined ? { width } : null,
        th.shadows.s1,
        webTransition,
        hovered ? styles.cardHovered : null,
      ]}
    >
      <Pressable
        onPress={() => onOpen(row)}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        accessibilityRole="button"
        {...focusRingProps}
        style={(state) => [styles.open, state.pressed ? styles.cardPressed : null]}
      >
        <View style={[styles.cardMedia, { backgroundColor: wash(cat, 0.84, th) }]}>
          {pin.thumbUrl ? (
            <Image
              source={{ uri: pin.thumbUrl }}
              style={StyleSheet.absoluteFill}
              resizeMode="cover"
            />
          ) : (
            <Icon icon={CATEGORY_ICONS[pin.category]} size={40} color={cat} />
          )}
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {text.title}
          </Text>
          <View style={styles.metaRow}>
            <Text style={styles.cardMeta}>{text.kind}</Text>
            <MetaDot color={th.colors.textSubtle} />
            <Text style={styles.cardMeta} numberOfLines={1}>
              {text.distance}
            </Text>
          </View>
          {text.count ? (
            <View style={styles.countRow}>
              <Icon icon={iconMap.Users} size={14} color={th.colors.textMuted} />
              <Text style={styles.count}>{text.count}</Text>
            </View>
          ) : null}
        </View>
      </Pressable>
      {onMeToo ? (
        <View style={styles.meToo}>
          <MeTooButton
            size="sm"
            label={t("wizard.duplicate.see_too")}
            accessibilityLabel={t("wizard.duplicate.see_too_a11y")}
            pressed={false}
            busy={meTooBusy}
            disabled={meTooDisabled}
            onPress={() => onMeToo(row)}
          />
        </View>
      ) : null}
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  card: {
    width: "100%",
    borderRadius: t.radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
  },
  open: { borderRadius: t.radius.lg },
  cardHovered: { borderColor: t.colors.borderStrong },
  cardPressed: { opacity: 0.85 },
  cardMedia: {
    aspectRatio: CARD_MEDIA_ASPECT,
    borderTopLeftRadius: t.radius.lg,
    borderTopRightRadius: t.radius.lg,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  cardBody: {
    padding: t.space["3"],
    gap: t.space["1"],
  },
  cardTitle: {
    fontFamily: t.fontFamily.bodyBold,
    fontSize: t.fontSize["16"],
    color: t.colors.text,
  },
  meToo: { paddingHorizontal: t.space["3"], paddingBottom: t.space["3"] },
  metaRow: { flexDirection: "row", alignItems: "center", gap: t.space["1"] },
  cardMeta: {
    fontFamily: t.fontFamily.bodyRegular,
    fontSize: t.fontSize["13"],
    color: t.colors.textMuted,
  },
  countRow: { flexDirection: "row", alignItems: "flex-start", gap: t.space["1"] },
  count: {
    flexShrink: 1,
    fontFamily: t.fontFamily.bodySemiBold,
    fontSize: t.fontSize["13"],
    color: t.colors.textMuted,
  },
}))

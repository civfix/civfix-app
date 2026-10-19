import React from "react"
import { View } from "react-native"
import { makeThemedStyles } from "../theme"
import { useLocale } from "../i18n"
import { Text } from "../typography"
import { Meter } from "./Meter"
import { SectionCard } from "./SectionCard"
import { formatStatValue } from "./statTileModel"
import type { StatTone } from "./StatTile"

export interface HeroFigureProps {
  value: string
  unit: string
  tone?: StatTone
  compact?: boolean
}

export function HeroFigure({ value, unit, tone = "neutral", compact = false }: HeroFigureProps) {
  const styles = useStyles()
  return (
    <View style={styles.figure}>
      <Text variant="title1"
        style={[
          styles.value,
          compact ? styles.valueCompact : null,
          tone === "success" ? styles.valueSuccess : null,
          tone === "danger" ? styles.valueDanger : null,
        ]}
        numberOfLines={1}
      >
        {value}
      </Text>
      <Text variant="footnoteStrong" style={styles.unit} numberOfLines={2}>
        {unit}
      </Text>
    </View>
  )
}

export interface HeroStatProps {
  label: string
  value: number
  limit: number | null
  limitLabel: string
  caption?: string
  tone?: StatTone
  compact?: boolean
  warnAt?: number | null
}

export function HeroStat({
  label,
  value,
  limit,
  limitLabel,
  caption,
  tone = "neutral",
  compact = false,
  warnAt,
}: HeroStatProps) {
  const styles = useStyles()
  const { locale } = useLocale()
  const shown = formatStatValue(value, locale) ?? String(value)
  return (
    <SectionCard>
      <View style={styles.root}>
        <Text variant="footnoteStrong">{label}</Text>
        <HeroFigure tone={tone} value={shown} unit={limitLabel} compact={compact} />
        {limit === null ? null : (
          <Meter
            value={value}
            max={limit}
            accessibilityLabel={`${label}: ${shown} ${limitLabel}`}
            {...(warnAt === undefined ? {} : { warnAt })}
          />
        )}
        {caption ? (
          <Text variant="caption" style={styles.caption}>
            {caption}
          </Text>
        ) : null}
      </View>
    </SectionCard>
  )
}

const useStyles = makeThemedStyles((t) => ({
  root: {
    gap: t.space["2"],
  },
  figure: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: t.space["2"],
  },
  value: {
    color: t.colors.text,
  },
  valueCompact: {
    ...t.type.title1,
  },
  valueSuccess: {
    color: t.colors.success,
  },
  valueDanger: {
    color: t.colors.danger,
  },
  unit: {
    flex: 1,
    minWidth: 0,
  },
  caption: {
    textAlign: "right",
  },
}))

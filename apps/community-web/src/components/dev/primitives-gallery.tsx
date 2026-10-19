"use client"

// Renders every shared primitive through react-native-web so contract fonts, lucide glyphs, the
// backdrop-filter ChromeSurface and layout can be checked visually at both breakpoints.
//
// The surrounding chrome is plain DOM, not react-native View: the web app's tsconfig carries no
// react-native types, because RN is only a webpack alias to react-native-web owned by @civfix/ui.

import React, { useState } from "react"
import {
  Brand,
  Text,
  Button,
  Avatar,
  StatusBadge,
  CategoryChip,
  CountBadge,
  Toggle,
  SettingsToggle,
  MetaDot,
  TextField,
  SegmentedCodeInput,
  LoadingState,
  EmptyState,
  SignInPrompt,
  DateBadge,
  ChromeSurface,
  iconMap,
  themeFor,
  useTheme,
  ThemeProvider,
  SectionCard,
  SegmentedControl,
  FilterChip,
  StatTile,
  StatTileRow,
  HeroStat,
  Meter,
  TrendSparkline,
  PhaseHeader,
  HeroSkeleton,
  TilesSkeleton,
  RowsSkeleton,
  type ColorSchemeName,
  type SparkPoint,
} from "@civfix/ui"
import { CapabilitiesProvider, makeFakeCapabilities } from "@civfix/ui/capabilities"
import type { ReportStatus, ReportCategory } from "@civfix/contract"

const noop = () => {}

const TEXT_VARIANTS = [
  "title1",
  "title2",
  "title3",
  "headline",
  "body",
  "footnote",
  "footnoteStrong",
  "caption",
  "captionStrong",
  "mono",
] as const

const STATUSES: ReportStatus[] = [
  "submitted",
  "acknowledged",
  "held",
  "in_progress",
  "published",
  "resolved",
  "rejected",
]

const CATEGORIES: ReportCategory[] = ["trash", "recycling", "graffiti", "hazard", "encampment", "water", "other"]

// Relative to today so the DateBadge stays representative over time.
const NEAR_FUTURE_ISO = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()

// A data URI keeps the photo Avatar free of any network dependency.
const PHOTO_URL =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#14b8a6"/><stop offset="1" stop-color="#db2777"/>' +
      "</linearGradient></defs>" +
      '<rect width="80" height="80" fill="url(#g)"/>' +
      '<circle cx="40" cy="30" r="14" fill="#ffffff" fill-opacity="0.85"/>' +
      '<rect x="16" y="48" width="48" height="28" rx="14" fill="#ffffff" fill-opacity="0.85"/>' +
      "</svg>",
  )

const staticTheme = themeFor("light")

const fakeCaps = makeFakeCapabilities()

const avatarShadowStyle = staticTheme.shadows.raised

/** data-section makes each block easy to target from the verification tooling. */
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const theme = useTheme()
  return (
    <section
      data-section={title}
      style={{
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.lg,
        border: `1px solid ${theme.colors.separator}`,
        padding: 16,
        marginTop: 12,
      }}
    >
      <Text variant="footnoteStrong" color={theme.colors.text3}>
        {title.toUpperCase()}
      </Text>
      <div
        style={{
          display: "flex",
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "flex-end",
          gap: 20,
          marginTop: 12,
        }}
      >
        {children}
      </div>
    </section>
  )
}

function Specimen({ note, children }: { note: string; children: React.ReactNode }) {
  const theme = useTheme()
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-start" }}>
      <Text variant="caption" color={theme.colors.text3}>
        {note}
      </Text>
      {children}
    </div>
  )
}

function Stack({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        flexBasis: "100%",
        display: "flex",
        flexDirection: "column",
        gap: 12,
        maxWidth: 520,
      }}
    >
      {children}
    </div>
  )
}

function StateBox({ children }: { children: React.ReactNode }) {
  const theme = useTheme()
  return (
    <div
      style={{
        display: "flex",
        width: 280,
        height: 240,
        borderRadius: theme.radius.md,
        border: `1px solid ${theme.colors.separator}`,
        backgroundColor: theme.colors.fill,
        overflow: "hidden",
      }}
    >
      {children}
    </div>
  )
}

/** Stripes behind the ChromeSurface, so the backdrop-filter is visible. */
function BlurStage({ note, children }: { note: string; children: React.ReactNode }) {
  const theme = useTheme()
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <Text variant="caption" color={theme.colors.text3}>
        {note}
      </Text>
      <div
        style={{
          position: "relative",
          width: 220,
          height: 132,
          borderRadius: theme.radius.md,
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ position: "absolute", inset: 0, display: "flex" }}>
          {["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#8b5cf6"].map((c) => (
            <div key={c} style={{ flex: 1, height: "100%", backgroundColor: c }} />
          ))}
        </div>
        <div style={{ position: "relative" }}>{children}</div>
      </div>
    </div>
  )
}

const SIGNUP_TREND: SparkPoint[] = [
  { key: "d1", value: 2 },
  { key: "d2", value: 5 },
  { key: "d3", value: 5 },
  { key: "d4", value: 9 },
  { key: "d5", value: 0 },
  { key: "d6", value: 14 },
  { key: "d7", value: 18 },
  { key: "d8", value: null },
  { key: "d9", value: 23 },
  { key: "d10", value: 31 },
  { key: "d11", value: 38 },
  { key: "d12", value: 44 },
]

const ARRIVALS: SparkPoint[] = [
  { key: "a1", value: 1 },
  { key: "a2", value: 4 },
  { key: "a3", value: 9 },
  { key: "a4", value: 12 },
  { key: "a5", value: 7 },
  { key: "a6", value: 3 },
  { key: "a7", value: 2 },
]

const RANGE_OPTIONS = [
  { key: "30d", label: "30d" },
  { key: "90d", label: "90d" },
  { key: "12mo", label: "12 mo" },
  { key: "all", label: "All" },
] as const

const SCOPE_OPTIONS = [
  { key: "personal", label: "Personal" },
  { key: "org", label: "Organization" },
] as const

function HostDashboardPanel({ scheme }: { scheme: ColorSchemeName }) {
  const t = themeFor(scheme)
  const [range, setRange] = useState<string>("90d")
  const [scope, setScope] = useState<string>("personal")
  const [filter, setFilter] = useState<string>("all")

  return (
    <ThemeProvider preference={scheme}>
      <div
        data-scheme={scheme}
        style={{
          flex: "1 1 360px",
          minWidth: 320,
          maxWidth: 560,
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          gap: 24,
          padding: 16,
          borderRadius: t.radius.lg,
          border: `1px solid ${t.colors.separator}`,
          backgroundColor: t.colors.bg,
        }}
      >
        <Text variant="footnoteStrong">{scheme} scheme</Text>

        <PhaseHeader
          phase="live"
          title="Ballona Creek cleanup"
          when="Sat, Mar 14 · 9:00 AM · Ballona Creek"
          relative="Started 40 min ago"
          cta={{ label: "Check in", icon: iconMap.ScanLine, onPress: noop }}
          secondary={{ label: "Message attendees", icon: iconMap.Megaphone, onPress: noop }}
        />

        <HeroStat
          label="Checked in"
          value={38}
          limit={42}
          limitLabel="of 42 registered"
          caption="As of 9:41 AM"
        />

        <StatTileRow columns={2}>
          <StatTile label="Still expected" value="4" />
          <StatTile tone="success" label="Walk-ups" value="6" />
          <StatTile tone="danger" label="No-shows" value="2" hint="2 of 42" />
          <StatTile label="Waitlist" value={null} />
        </StatTileRow>

        <SectionCard
          label="Numbers"
          variant="list"
          listHeader={
            <div style={{ padding: "16px 16px 8px" }}>
              <SegmentedControl
                size="sm"
                label="Range"
                options={RANGE_OPTIONS}
                selected={range}
                onSelect={setRange}
              />
            </div>
          }
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 16, padding: 16 }}>
            <StatTileRow columns={2}>
              <StatTile label="Registrations" value="1,284" trend={SIGNUP_TREND} />
              <StatTile label="Attendance rate" value="82%" />
            </StatTileRow>
            <TrendSparkline
              points={SIGNUP_TREND}
              kind="bars"
              height={24}
              endLabel="44 on Mar 12"
              accessibilityLabel="Registrations, last 90 days, latest 44 on Mar 12"
            />
            <TrendSparkline
              points={ARRIVALS}
              kind="line"
              height={56}
              endLabel="2 at 10:30 AM"
              accessibilityLabel="Arrivals, 15-minute blocks, latest 2 at 10:30 AM"
            />
          </div>
        </SectionCard>

        <SectionCard label="Attendees">
          <div style={{ display: "flex", flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {[
              { key: "all", label: "All", count: 42 },
              { key: "checked_in", label: "Checked in", count: 38 },
              { key: "waitlist", label: "Waitlist", count: 0 },
            ].map((chip) => (
              <FilterChip
                key={chip.key}
                label={chip.label}
                count={chip.count}
                selected={filter === chip.key}
                onPress={() => setFilter(chip.key)}
              />
            ))}
          </div>
        </SectionCard>

        <SegmentedControl
          label="Scope"
          options={SCOPE_OPTIONS}
          selected={scope}
          onSelect={setScope}
        />

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <Meter value={18} max={40} accessibilityLabel="18 of 40 spots" />
          <Meter value={38} max={40} accessibilityLabel="38 of 40 spots" />
          <Meter value={40} max={40} accessibilityLabel="40 of 40 spots" />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <Button label="Share event" icon={iconMap.Share} onPress={noop} />
          <Button label="Cancel event" variant="destructive" icon={iconMap.Ban} onPress={noop} />
          <Button variant="secondary" label="Edit event" icon={iconMap.Pencil} onPress={noop} />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <HeroSkeleton />
          <TilesSkeleton columns={2} />
          <RowsSkeleton rows={3} />
        </div>
      </div>
    </ThemeProvider>
  )
}

export default function PrimitivesGallery() {
  const theme = useTheme()
  const [toggleA, setToggleA] = useState(true)
  const [toggleB, setToggleB] = useState(false)
  const [settingsA, setSettingsA] = useState(true)
  const [settingsB, setSettingsB] = useState(false)
  const [code, setCode] = useState("12")

  return (
    <CapabilitiesProvider value={fakeCaps}>
      <main
        style={{
          minHeight: "100vh",
          boxSizing: "border-box",
          padding: 24,
          paddingBottom: 96,
          backgroundColor: theme.colors.bg,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 8 }}>
          <Text variant="title1">Primitives gallery</Text>
          <Text variant="body" color={theme.colors.text2}>
            Every shared @civfix/ui primitive via react-native-web.
          </Text>
        </div>

        <section
          data-section="Host dashboard primitives (light + dark)"
          style={{
            backgroundColor: theme.colors.surface,
            borderRadius: theme.radius.lg,
            border: `1px solid ${theme.colors.separator}`,
            padding: 16,
            marginTop: 12,
          }}
        >
          <Text variant="footnoteStrong" color={theme.colors.text3}>
            HOST DASHBOARD PRIMITIVES (LIGHT + DARK)
          </Text>
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              flexWrap: "wrap",
              alignItems: "flex-start",
              gap: 20,
              marginTop: 12,
            }}
          >
            <HostDashboardPanel scheme="light" />
            <HostDashboardPanel scheme="dark" />
          </div>
        </section>

        <Section title="Brand (sizes 24 / 40 / 64)">
          <Specimen note="size 24">
            <Brand size={24} />
          </Specimen>
          <Specimen note="size 40 (default)">
            <Brand size={40} />
          </Specimen>
          <Specimen note="size 64">
            <Brand size={64} />
          </Specimen>
        </Section>

        <Section title="Text (the named styles)">
          {TEXT_VARIANTS.map((v) => (
            <Specimen key={v} note={v}>
              <Text variant={v}>The quick brown fox 0123456789</Text>
            </Specimen>
          ))}
        </Section>

        <Section title="PrimaryButton">
          <Specimen note="primary">
            <Button label="Submit report" onPress={noop} />
          </Specimen>
          <Specimen note="dark">
            <Button label="Continue" onPress={noop} />
          </Specimen>
          <Specimen note="outline">
            <Button label="Cancel" variant="secondary" onPress={noop} />
          </Specimen>
          <Specimen note="ghost">
            <Button label="Skip" variant="tertiary" onPress={noop} />
          </Specimen>
          <Specimen note="loading">
            <Button label="Submitting" loading onPress={noop} />
          </Specimen>
          <Specimen note="with icon (Check)">
            <Button label="Mark resolved" icon={iconMap.Check} onPress={noop} />
          </Specimen>
        </Section>

        <Section title="SecondaryButton">
          <Specimen note="sm">
            <Button variant="secondary" label="Filter" size="compact" onPress={noop} />
          </Specimen>
          <Specimen note="md (default)">
            <Button variant="secondary" label="Add member" onPress={noop} />
          </Specimen>
          <Specimen note="lg">
            <Button variant="secondary" label="Set location" onPress={noop} />
          </Specimen>
          <Specimen note="with icon (UserPlus)">
            <Button variant="secondary" label="Invite" icon={iconMap.UserPlus} onPress={noop} />
          </Specimen>
        </Section>

        <Section title="Avatar">
          <Specimen note="monogram (default 36)">
            <Avatar name="Sam Rivera" />
          </Specimen>
          <Specimen note="size 22">
            <Avatar name="Ada Lovelace" seed="ada" size={22} />
          </Specimen>
          <Specimen note="size 36">
            <Avatar name="Grace Hopper" seed="grace" size={36} />
          </Specimen>
          <Specimen note="size 64">
            <Avatar name="Lin Manuel" seed="lin" size={64} />
          </Specimen>
          <Specimen note="photoUrl (64)">
            <Avatar name="Jo Doe" photoUrl={PHOTO_URL} size={64} />
          </Specimen>
          <Specimen note="style passthrough (s1 shadow)">
            <Avatar name="Mara Vance" seed="mara" size={64} style={avatarShadowStyle} />
          </Specimen>
        </Section>

        <Section title="StatusBadge (one per status)">
          {STATUSES.map((s) => (
            <Specimen key={s} note={s}>
              <StatusBadge status={s} />
            </Specimen>
          ))}
        </Section>

        <Section title="CategoryChip (icon only)">
          {CATEGORIES.map((c) => (
            <Specimen key={c} note={c}>
              <CategoryChip category={c} />
            </Specimen>
          ))}
        </Section>

        <Section title="CategoryChip (showLabel)">
          {CATEGORIES.map((c) => (
            <Specimen key={c} note={c}>
              <CategoryChip category={c} showLabel />
            </Specimen>
          ))}
        </Section>

        <Section title="CountBadge">
          {([1, 9, 99, 100] as const).map((n) => (
            <Specimen key={`sm-${n}`} note={`sm / ${n}`}>
              <CountBadge count={n} size="sm" />
            </Specimen>
          ))}
          {([1, 9, 99, 100] as const).map((n) => (
            <Specimen key={`md-${n}`} note={`md / ${n}`}>
              <CountBadge count={n} size="md" />
            </Specimen>
          ))}
        </Section>

        <Section title="Toggle (tap to flip)">
          <Stack>
            <Toggle
              label="Blocking the sidewalk"
              helper="Flag if pedestrians cannot pass"
              value={toggleA}
              onValueChange={setToggleA}
            />
            <Toggle label="Safety hazard" value={toggleB} onValueChange={setToggleB} />
          </Stack>
        </Section>

        <Section title="SettingsToggle (tap to flip)">
          <Specimen note={`on (value=${settingsA})`}>
            <SettingsToggle
              value={settingsA}
              onValueChange={setSettingsA}
              accessibilityLabel="Setting A"
            />
          </Specimen>
          <Specimen note={`off (value=${settingsB})`}>
            <SettingsToggle
              value={settingsB}
              onValueChange={setSettingsB}
              accessibilityLabel="Setting B"
            />
          </Specimen>
        </Section>

        <Section title="MetaDot (between two Text nodes)">
          <div style={{ display: "flex", flexDirection: "row", alignItems: "center" }}>
            <Text variant="caption" color={theme.colors.text2}>
              Wed
            </Text>
            <MetaDot />
            <Text variant="caption" color={theme.colors.text2}>
              3:30 PM
            </Text>
            <MetaDot />
            <Text variant="caption" color={theme.colors.text2}>
              Riverside Park
            </Text>
          </div>
        </Section>

        <Section title="TextField">
          <Stack>
            <TextField
              label="Email"
              helper="We send a 6-digit sign-in code."
              placeholder="you@example.com"
              defaultValue="resident@civfix.org"
            />
            <TextField
              label="Description"
              helper="What did you notice?"
              placeholder="Describe the issue"
              multiline
              defaultValue="Overflowing bin at the corner of 4th and Main."
            />
          </Stack>
        </Section>

        <Section title="SegmentedCodeInput (6-cell)">
          <SegmentedCodeInput value={code} onChangeText={setCode} length={6} autoFocus={false} />
        </Section>

        <Section title="StateView">
          <Specimen note="LoadingState">
            <StateBox>
              <LoadingState />
            </StateBox>
          </Specimen>
          <Specimen note="EmptyState (icon + title + body)">
            <StateBox>
              <EmptyState
                icon={iconMap.Trash2}
                title="No reports yet"
                body="Reports you submit will show up here for you to track."
              />
            </StateBox>
          </Specimen>
          <Specimen note="SignInPrompt (onSignIn no-op)">
            <StateBox>
              <SignInPrompt
                icon={iconMap.LogIn}
                title="Sign in to continue"
                body="Sign in to report issues and join cleanups in your neighborhood."
                onSignIn={noop}
              />
            </StateBox>
          </Specimen>
        </Section>

        <Section title="DateBadge (near-future)">
          <Specimen note="size 56 (default)">
            <DateBadge iso={NEAR_FUTURE_ISO} />
          </Specimen>
          <Specimen note="size 44 (compact)">
            <DateBadge iso={NEAR_FUTURE_ISO} />
          </Specimen>
        </Section>

        <Section title="ChromeSurface (over a colorful backdrop)">
          <BlurStage note="kind=button">
            <ChromeSurface kind="button" style={blurButtonStyle}>
              <Text variant="headline">button</Text>
            </ChromeSurface>
          </BlurStage>
          <BlurStage note="kind=sheet">
            <ChromeSurface kind="sheet" style={blurSheetStyle}>
              <Text variant="headline">sheet glass</Text>
            </ChromeSurface>
          </BlurStage>
          <BlurStage note="kind=popover">
            <ChromeSurface kind="popover" style={blurPopoverStyle}>
              <Text variant="headline">popover</Text>
            </ChromeSurface>
          </BlurStage>
        </Section>
      </main>
    </CapabilitiesProvider>
  )
}

const blurButtonStyle = {
  paddingHorizontal: 16,
  paddingVertical: 10,
  borderRadius: staticTheme.radius.pill,
  alignItems: "center",
  justifyContent: "center",
} as const

const blurSheetStyle = {
  paddingHorizontal: 24,
  paddingVertical: 16,
  borderRadius: staticTheme.radius.lg,
  alignItems: "center",
  justifyContent: "center",
} as const

const blurPopoverStyle = {
  paddingHorizontal: 18,
  paddingVertical: 12,
  borderRadius: staticTheme.radius.md,
  alignItems: "center",
  justifyContent: "center",
} as const

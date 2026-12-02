import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { visibleAttendeeSlots } from "../linkedEventCardModel"

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8")
const code = (source: string): string =>
  source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")

describe("NotificationsBody rows survive a parent re-render", () => {
  const SRC = code(read("../NotificationsBody.tsx"))

  it("memoizes the row and hands it stable callbacks", () => {
    expect(SRC).toContain("const NotificationRow = memo(function NotificationRow(")
    expect(SRC).toMatch(/const renderItem = useCallback\(/)
    expect(SRC).toContain("renderItem={renderItem}")
    expect(SRC).not.toMatch(/renderItem=\{\(\{ item \}/)
    expect(SRC).not.toMatch(/onPress=\{\(\) => onPressItem\(item\)\}/)
  })

  it("depends on the mutation's stable `mutate`, not the churning result object", () => {
    expect(SRC).toContain("const mutateRead = markRead.mutate")
    expect(SRC).not.toMatch(/}, \[markRead\]\)/)
  })

  it("keeps the empty-data array stable so `data` does not change identity per render", () => {
    expect(SRC).toContain("query.data ?? NO_NOTIFICATIONS")
    expect(SRC).toContain("const NO_NOTIFICATIONS: readonly NotificationDTO[] = []")
  })
})

describe("MembersBody coalesces its roster before the grouping memo", () => {
  const SRC = code(read("../MembersBody.tsx"))

  it("wraps the per-kind flatMap in a memo keyed on the query data", () => {
    expect(SRC).toMatch(/const items: RosterPerson\[\] = useMemo\(/)
    expect(SRC).toContain("[roomKind, groupPages, reportRoster, attendeeRoster]")
  })

  it("no longer allocates the roster inline in the render body", () => {
    expect(SRC).not.toMatch(/const items: RosterPerson\[\] =\s*\n\s*roomKind === "group"/)
  })
})

describe("FeedBody hands the FlatList stable props", () => {
  const SRC = code(read("../FeedBody.tsx"))

  it("hoists the key extractor out of the render and takes the refresh palette from the shared hook", () => {
    expect(SRC).toContain("keyExtractor={postKeyExtractor}")
    expect(SRC).toContain("const postKeyExtractor = (item: PostDTO): string => item.id")
    expect(SRC).toContain("const refreshSpinner = useRefreshControlProps()")
    expect(SRC).toContain("{...refreshSpinner}")
    expect(SRC).not.toMatch(/keyExtractor=\{\(item: PostDTO\) => item\.id\}/)
  })

  it("keeps no private copy of the refresh colors, and reaches for no theme of its own", () => {
    expect(SRC).not.toContain("refreshColors")
    expect(SRC).not.toContain("tintColor=")
    expect(SRC).not.toContain("useTheme")
  })

  it("keeps the entrance style STABLE, or the header memo below it is dead on arrival", () => {
    const entrance = read("../useEntranceAnimation.ts")
    expect(SRC).toContain("const entranceStyle = useEntranceAnimation({")
    expect(entrance).toMatch(/^ {2}return useMemo\(\(\) => \{/m)
    expect(entrance).toContain("}, [progress, scale, translateY])")
    expect(entrance).not.toMatch(/^ {2}return \{/m)
    expect(SRC).toContain(
      "const headerStyle = useMemo(() => [entranceStyle, styles.headerInset], [entranceStyle, styles])",
    )
  })

  it("memoizes every element slot and every composed style array", () => {
    for (const slot of ["header", "empty", "footer"]) {
      expect(SRC, `${slot} is rebuilt per render`).toMatch(new RegExp(`const ${slot} = useMemo\\(`))
    }
    expect(SRC).toContain("contentContainerStyle={contentStyle}")
    expect(SRC).toContain("refreshControl={refresh}")
    expect(SRC).toContain(
      "const emptyStyle = useMemo(() => [styles.list, styles.headerInset, styles.emptyFill], [styles])",
    )
    expect(SRC).toContain(
      "const footerStyle = useMemo(() => [styles.footer, styles.headerInset], [styles])",
    )
  })

  it("gives the header's only control a stable press handler, never an inline arrow", () => {
    expect(SRC).toContain(
      'const openComposer = useCallback(() => useNavStore.getState().push({ kind: "composer" }), [])',
    )
    expect(SRC).toContain("onPress={openComposer}")
    expect(SRC).not.toMatch(/onPress=\{\(\) =>/)
  })

  it("uses the shared alpha helper instead of a private hex-to-rgba copy", () => {
    expect(SRC).toContain('import { alpha } from "../theme/alpha"')
    expect(SRC).not.toContain("function withAlpha(")
  })

  it("carries no leftover empty-expression artifacts from the comment stripper", () => {
    expect(SRC).not.toMatch(/^\s*\{ \}\s*$/m)
  })
})

describe("LinkedEventCard does not fetch a roster per feed row", () => {
  const SRC = code(read("../LinkedEventCard.tsx"))

  it("gates the attendee query behind the DETAIL variant, and the default is the feed row", () => {
    expect(SRC).toContain('variant = "feed"')
    expect(SRC).toContain('const showControls = variant === "detail" && !selectable')
    expect(SRC).toContain("useCleanupAttendees(showControls ? event.id : undefined)")
  })

  it("keeps the cheap path intact: the ref's own count and organizer", () => {
    const model = code(read("../linkedEventCardModel.ts"))
    expect(model).toContain("const going = context.going ?? event.going")
    expect(model).toContain("attendeePreview: attendees.length > 0 ? attendees : [event.organizer]")
  })

  it("renders no RSVP pill and no attendee footer unless the host opts in", () => {
    const mount = SRC.slice(
      SRC.indexOf("{showControls ? ("),
      SRC.indexOf("if (!onRemove) return card"),
    )
    expect(mount).toContain("<EventCardFooter")
    expect(mount).not.toContain("<RsvpPill")

    const footer = SRC.slice(
      SRC.indexOf("function EventCardFooter("),
      SRC.indexOf("export function LinkedEventCard("),
    )
    expect(footer).toContain("useJoinCleanup(eventId)")
    expect(footer).toContain("<AttendeeStack")
    expect(footer).toContain("<RsvpPill")
  })

  it("instantiates no join mutation on a feed row, because the footer owns it", () => {
    const card = SRC.slice(SRC.indexOf("export function LinkedEventCard("))
    expect(card).not.toContain("useJoinCleanup(")
    expect((SRC.match(/useJoinCleanup\(/g) ?? []).length).toBe(1)
  })

  it("still paints a stack once the footer is asked for, so it is never a bare count", () => {
    expect(SRC).toContain(
      "const visibleCount = visibleAttendeeSlots(model.attendeePreview.length, model.going)",
    )
    expect(visibleAttendeeSlots(1, 3)).toBe(3)
    expect(visibleAttendeeSlots(1, 40)).toBe(3)
    expect(SRC).toContain("{showAvatars ? (")
  })

  it("the THREAD's single focal card opts in - one roster per screen, not one per row", () => {
    const focal = code(read("../thread/ThreadFocalPost.tsx"))
    expect(focal).toMatch(
      /<LinkedEventCard\s+event=\{linkedEvent\}\s+layout="list"\s+variant="detail"/,
    )
  })

  it("the list-scale rows stay on the default feed variant", () => {
    for (const rel of ["../PostCard.tsx", "../thread/ThreadReplyRow.tsx"]) {
      expect(code(read(rel)), `${rel} must not opt a list row into the roster fetch`).not.toContain(
        'variant="detail"',
      )
    }
  })

  it("paints the card on the shared surface recipe and keeps no beige fill anywhere", () => {
    const card = SRC.slice(SRC.indexOf("  card: {"), SRC.indexOf("  cardStrip: {"))
    expect(card).toContain("backgroundColor: t.colors.surface")
    expect(card).toContain("borderColor: t.colors.border")
    expect(card).toContain("...t.shadows.s1")
    expect(card).toContain("borderRadius: t.radius.lg")
    expect(card).not.toContain("overflow")
    expect(SRC).not.toContain("backgroundColor: t.colors.sun")
    expect(SRC).not.toContain("borderColor: t.colors.sun")
  })
})

describe("Avatar", () => {
  const SRC = code(read("../../primitives/Avatar.tsx"))

  it("memoizes the monogram text style on size, so the Text child keeps its identity", () => {
    expect(SRC).toContain("const monogramStyle = useMemo<TextStyle>(")
    expect(SRC).toContain("[size]")
    expect(SRC).toContain("style={monogramStyle}")
  })

  it("renders the monogram UNDER the photo, so a loading avatar is never a blank disc", () => {
    const monogramAt = SRC.indexOf("{monogram(name)}")
    const imageAt = SRC.indexOf("<Image")
    expect(monogramAt).toBeGreaterThan(-1)
    expect(imageAt).toBeGreaterThan(monogramAt)
    expect(SRC).toContain("backgroundColor: color")
    expect(SRC).not.toContain("showPhoto ? theme.colors.neutral.paper2 : color")
  })
})

describe("Toast", () => {
  const SRC = code(read("../../primitives/Toast.tsx"))

  it("lets taps through everywhere but the card, which dismisses itself", () => {
    expect(SRC).toContain('<View style={[styles.overlay, pointerEventStyles["box-none"]]}>')
    expect(SRC).not.toContain("pointerEventStyles.none")
    expect(SRC).toContain("onPress={dismiss}")
  })

  it("paints one toast at a time, the outgoing one crossfading out", () => {
    expect(SRC).toContain("if (previous !== null) retire(previous)")
    expect(SRC).toContain("currentId.current = id")
  })
})

describe("ConversationBody surfaces the chat hook's transient error", () => {
  const SRC = code(read("../ConversationBody.tsx"))

  it("toasts once per distinct error instance, not per render, with code-aware copy", () => {
    expect(SRC).toContain("const transientError = chat.transientError")
    expect(SRC).toContain("toastedErrorRef.current === transientError")
    expect(SRC).toContain(
      'toast.show(t(transientErrorCopyKey(transientError.code)), { variant: "error" })',
    )
  })

  it("puts the current calendar day in the render-item memo key", () => {
    expect(SRC).toContain("const now = todayKey()")
    expect(SRC).toContain("[tDate, locale, now]")
    expect(SRC).toContain("buildRenderItems(chat.items, isGroup, dayLabels, breakLabel)")
    expect(SRC).toContain("[chat.items, isGroup, dayLabels, breakLabel]")
  })
})

describe("the thumbnail contexts spend the 400px rendition, and the lightbox gets real dimensions", () => {
  const LIGHTBOX_ITEMS = code(read("../../lightbox/lightboxItems.ts"))

  it("ReportDetailBody's strip reads thumbUrl for images too, and passes width/height on", () => {
    const SRC = code(read("../reportDetail/ReportGallery.tsx"))
    expect(SRC).toContain("const thumbUri = m.thumbUrl ?? m.url")
    expect(SRC).not.toContain('m.kind === "video" ? (m.thumbUrl ?? m.url) : m.url')
    expect(SRC).toContain("const lightboxItems = toLightboxItems(ready)")
    expect(LIGHTBOX_ITEMS).toMatch(
      /thumbUrl: item\.thumbUrl \?\? null,\s*width: item\.width \?\? null,\s*height: item\.height \?\? null,/,
    )
  })

  it("MessageBubble's 220pt attachment decodes the thumb, and its lightbox keeps full resolution", () => {
    const SRC = code(read("../conversation/BubbleAttachments.tsx"))
    expect(SRC).toContain("thumbUri={m.thumbUrl ?? null}")
    expect(SRC).toContain("const lightboxItems = toLightboxItems(attachments)")
    expect(LIGHTBOX_ITEMS).toMatch(
      /thumbUrl: item\.thumbUrl \?\? null,\s*width: item\.width \?\? null,\s*height: item\.height \?\? null,/,
    )
    expect(LIGHTBOX_ITEMS).toContain("url: item.url")
  })
})

describe("slot board rows repaint only when their own props change", () => {
  const BLOCK = code(read("../EventSlotsBlock.tsx"))
  const ROW = code(read("../EventSlotRow.tsx"))

  it("memoizes SlotRow and hands it slot-id handlers instead of per-row closures", () => {
    expect(ROW).toContain("export const SlotRow = memo(function SlotRow(")
    expect(BLOCK).toContain("onToggle={onToggle}")
    expect(BLOCK).toContain("{...(interactive ? { onClaim: run } : {})}")
    expect(BLOCK).not.toMatch(/onToggle=\{\(\) => onToggle\(slot\.id\)\}/)
    expect(ROW).toContain("onClaim(mine ? null : slot.id, slot.id, slot.title)")
  })

  it("depends on the mutations' stable mutate and the query's refetch", () => {
    expect(BLOCK).toContain(
      "[boardBusy, mutateClaim, cleanupId, general, mutateJoin, onError, requireAuth, slots, t, toast]",
    )
    expect(BLOCK).toContain("[refetchAttendees]")
  })
})

describe("member lists do not rebuild per render", () => {
  it("MemberPicker memoizes its rows and reads selection from a Set", () => {
    const SRC = code(read("../MemberPicker.tsx"))
    expect(SRC).toMatch(/const rows = useMemo\(/)
    expect(SRC).toContain(
      "const selectedIds = useMemo(() => new Set(selected.map((p) => p.id)), [selected])",
    )
    expect(SRC).toContain("selected={selectedIds.has(item.id)}")
  })

  it("GroupInfoBody's row action keeps its identity across renders", () => {
    const SRC = code(read("../GroupInfoBody.tsx"))
    expect(SRC).toContain("[mutateRemove, mutateRole, id, onRowActionError]")
  })
})

describe("message bubbles keep their memoized children stable", () => {
  it("the context-menu opener is a stable callback, and an empty attachment list is shared", () => {
    const MENU = code(read("../conversation/useBubbleContextMenu.ts"))
    const BUBBLE = code(read("../conversation/MessageBubble.tsx"))
    expect(MENU).toContain("const open = useCallback(")
    expect(MENU).toContain("const close = useCallback(")
    expect(BUBBLE).toContain("const atts = message.attachments ?? NO_ATTACHMENTS")
  })
})

describe("animated styles and component types are built once, not per render", () => {
  it("the feed share preview and the new-posts pill memoize their interpolations", () => {
    expect(code(read("../FeedShareBlock.tsx"))).toMatch(/const enterStyle = useMemo\(/)
    expect(code(read("../feed/NewPostsPill.tsx"))).toMatch(/const motionStyle = useMemo\(/)
  })

  it("the dashboard scope avatar keeps one component type while the scope is unchanged", () => {
    const SRC = code(read("../host/dashboard/DashboardHeader.tsx"))
    expect(SRC).toMatch(
      /const scopeIcon = useMemo\(\s*\(\) => avatarIcon\(avatarName, avatarSeed, avatarPhoto\),\s*\[avatarName, avatarSeed, avatarPhoto\],/,
    )
  })

  it("address URLs are keyed on the coordinates, not the caller's point literal", () => {
    const SRC = code(read("../useAddressActions.ts"))
    expect(SRC).toContain("[resolved, lat, lng, verified, title]")
  })
})

import { MIN_TOUCH_TARGET, makeThemedStyles } from "../../theme"

export const usePostComposerStyles = makeThemedStyles((t) => ({
  root: { flex: 1, backgroundColor: t.colors.bg },
  header: { paddingHorizontal: t.space["4"] },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: t.space["4"], paddingTop: t.space["2"], paddingBottom: t.space["10"] },
  fields: { gap: t.space["4"] },
  messageSection: { gap: t.space["2"] },
  input: { paddingVertical: 0, ...t.type.body, color: t.colors.text, textAlignVertical: "top" },
  quoted: {},
  quotedSkeleton: { height: 96, borderRadius: t.radius.lg, backgroundColor: t.colors.fill },
  quotedUnavailable: { padding: t.space["4"], borderRadius: t.radius.lg, backgroundColor: t.colors.fill },
  attachedStack: { gap: t.space["2"] },
  panel: { gap: t.space["2"] },
  panelList: { maxHeight: 284 },
  groupPlaceholder: { height: 64, borderRadius: t.radius.lg, backgroundColor: t.colors.fill },
  // Plain buttons hang their padding into the gutter, so the first label lines up with the words above it.
  toolbar: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: t.space["1"], marginLeft: -t.space["3"] },
  toolbarButton: { paddingHorizontal: t.space["3"] },
  listAction: { minHeight: MIN_TOUCH_TARGET, justifyContent: "center", alignSelf: "flex-start", paddingHorizontal: t.space["2"], borderRadius: t.radius.pill },
  listActionFlush: { paddingHorizontal: 0 },
  listActionPressed: { opacity: 0.55 },
  listActionText: { color: t.colors.text },
  error: { color: t.colors.danger },
}))

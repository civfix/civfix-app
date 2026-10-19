import { makeThemedStyles, PRESSED_OPACITY_SUBTLE } from "../../theme"

export const useReportDetailSharedStyles = makeThemedStyles((t) => ({
  eyebrow: {
    ...t.type.captionStrong,
    color: t.colors.text3,
    marginBottom: t.space["3"],
  },
  pressed: {
    opacity: PRESSED_OPACITY_SUBTLE,
  },
}))

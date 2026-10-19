import { makeThemedStyles } from "../../theme"

export const useEditorStyles = makeThemedStyles((t) => ({
  note: {
    ...t.type.caption,
    color: t.colors.text3,
  },
  hint: {
    ...t.type.caption,
    color: t.colors.text3,
  },
  hintError: {
    color: t.colors.danger,
  },
  hintOk: {
    color: t.colors.action,
  },
  field: {
    gap: t.space["1"],
  },
  fieldLabel: {
    ...t.type.captionStrong,
    color: t.colors.text2,
  },
}))

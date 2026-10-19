import type { TextStyle, ViewStyle } from "react-native"
import { inputFocusedStyle, type Theme } from "../../theme"

interface PostComposerStyleParts {
  inputSurfaceFocused: ViewStyle
  addMediaDisc: ViewStyle
  addMediaDisabled: ViewStyle
  postButtonDisabled: ViewStyle
  postButtonText: TextStyle
  postButtonTextDisabled: TextStyle
}

export function postComposerStyleParts(t: Theme): PostComposerStyleParts {
  return {
    inputSurfaceFocused: inputFocusedStyle(t),
    addMediaDisc: { width: 36, height: 36, borderRadius: t.radius.lg, alignItems: "center", justifyContent: "center", backgroundColor: t.colors.fill },
    addMediaDisabled: { opacity: 0.52 },
    postButtonDisabled: { backgroundColor: t.colors.fill },
    postButtonText: { color: t.colors.surface, ...t.type.headline },
    postButtonTextDisabled: { color: t.colors.text3 },
  }
}

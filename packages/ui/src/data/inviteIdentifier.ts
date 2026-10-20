export type InviteIdentifierKind = "handle" | "email"

/**
 * Something with an @ after its first letter and a dot after that is an email; anything else is a handle.
 * Shared by the app's invite sheets and the web console's invite drawers, which both take one field.
 */
export function identifierKindOf(text: string): InviteIdentifierKind {
  const trimmed = text.trim()
  const at = trimmed.indexOf("@")
  return at > 0 && trimmed.indexOf(".", at) > at ? "email" : "handle"
}

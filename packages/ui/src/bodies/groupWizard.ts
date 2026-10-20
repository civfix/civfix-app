/**
 * The gate and draft normalization behind the New-group page. RN-free so it unit-tests directly under vitest.
 * Create needs a non-blank name within the contract's cap and at least ONE other person: the server adds the
 * creator as owner, so the contract allows an empty invite list, but a group of one is a dead room.
 */
import { CHAT_GROUP_DESCRIPTION_MAX, CHAT_GROUP_NAME_MAX, type ChatGroupDTO } from "@civfix/contract"
import type { DetailEntry } from "../nav"

export function canProceedToIdentity(selectedCount: number): boolean {
  return selectedCount >= 1
}

export function canCreateGroup(name: string, description = ""): boolean {
  const trimmed = name.trim()
  return (
    trimmed.length >= 1 &&
    trimmed.length <= CHAT_GROUP_NAME_MAX &&
    description.trim().length <= CHAT_GROUP_DESCRIPTION_MAX
  )
}

/** The one-page create: a name within the cap and at least one other person. */
export function canCreateGroupWith(name: string, memberCount: number): boolean {
  return canCreateGroup(name) && canProceedToIdentity(memberCount)
}

export function normalizeGroupDraft(
  name: string,
  description: string,
): { name: string; description?: string } {
  const trimmedName = name.trim()
  const trimmedDescription = description.trim()
  return {
    name: trimmedName,
    ...(trimmedDescription ? { description: trimmedDescription } : {}),
  }
}

/** The wizard's own entry is replaced, so Back from the new room returns to where the wizard opened. */
export function stackOpeningGroup(
  stack: readonly DetailEntry[],
  group: Pick<ChatGroupDTO, "id" | "name">,
): DetailEntry[] {
  return [...stack.slice(0, -1), { kind: "thread", id: group.id, roomKind: "group", title: group.name }]
}

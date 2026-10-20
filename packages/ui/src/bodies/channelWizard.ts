/**
 * The New-channel page's gate. A channel is named (and optionally described) and given a visibility on one
 * page; subscribers are never required, since the owner broadcasts and people join later. Identity caps live
 * in groupWizard, so both create pages mirror CreateChatGroupRequestSchema from one place.
 */
import { canCreateGroup } from "./groupWizard"

/** The channel's visibility choice (mirrors CreateChatGroupRequestSchema's `visibility` enum). */
export type ChannelVisibility = "private" | "public"

/** The visibility radio's default selection (a channel is private until the creator opens it). */
export const CHANNEL_DEFAULT_VISIBILITY: ChannelVisibility = "private"

/** Subscribers are optional, so the Create gate never inspects the selection count. */
export function canCreateChannel(name: string, description = ""): boolean {
  return canCreateGroup(name, description)
}

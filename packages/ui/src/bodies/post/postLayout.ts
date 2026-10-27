/**
 * How a post row lays out its anatomy (byline, text, attachments, actions) in a list.
 * - `stacked`: the byline carries the avatar, and text, media and the linked report or event run the full
 *   content width. A neighborhood feed is mostly photos of places and the reports and events they link to,
 *   so the evidence gets the width; the open post uses the same layout, so a row and its detail match.
 * - `gutter`: the avatar hangs in a 40pt gutter and everything else sits in the column beside it.
 */
export type PostRowLayout = "stacked" | "gutter"

export const FEED_POST_LAYOUT: PostRowLayout = "stacked"

/** The avatar that leads a post in a list and on its own screen; replies step down so the focal post leads. */
export const POST_AVATAR = 40
export const REPLY_AVATAR = 32
export const NESTED_REPLY_AVATAR = 24
export const EMBED_AVATAR = 20

/**
 * How a post row lays out its anatomy (byline, text, attachments, actions) in a list.
 * - `stacked`: the byline carries the avatar, and text, media and the linked report or event run the full
 *   content width. A neighborhood feed is mostly photos of places and the reports and events they link to,
 *   so the evidence gets the width; the open post uses the same layout, so a row and its detail match.
 * - `gutter`: the avatar hangs in a 40pt gutter and everything else sits in the column beside it.
 */
export type PostRowLayout = "stacked" | "gutter"

export const FEED_POST_LAYOUT: PostRowLayout = "stacked"

/**
 * How a post draws the report it links when the post has no photos of its own.
 * - `preview`: the report's photo at the post's media width, then title, info line and place. The photo of
 *   the problem is the post's evidence.
 * - `row`: the canonical report row (40pt photo or pin), the same face as in every report list.
 * A post with its own photos always uses the row, without a thumbnail, so no photo shows twice.
 */
export type LinkedReportFace = "preview" | "row"

export const LINKED_REPORT_FACE: LinkedReportFace = "preview"

/** The avatar that leads a post in a list and on its own screen; replies step down so the focal post leads. */
export const POST_AVATAR = 40
export const REPLY_AVATAR = 32
export const NESTED_REPLY_AVATAR = 24
export const EMBED_AVATAR = 20

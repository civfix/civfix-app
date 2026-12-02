import type { PollDTO, ReactionEmoji, ReactionSummaryDTO } from "@civfix/contract"
import { buildReactionChipModel } from "../../primitives/reactionChipModel"
import { pollInteractivity, pollPercent } from "../../primitives/pollBubbleModel"
import type { ChatBodyToken } from "./chatLinks"
import type { CivfixLinkKind } from "./civfixLinks"

export interface SpokenEmbed {
  url: string
  kind: CivfixLinkKind
  /** The card's own name once it has loaded, else null. */
  name: string | null
}

export interface BubbleReadingCopy {
  whoWhen: (name: string, time: string) => string
  embed: (kind: CivfixLinkKind, name: string | null) => string
  attachments: (count: number) => string
  reaction: (emoji: ReactionEmoji, count: number) => string
  reactions: (list: string) => string
  pollKind: (anonymous: boolean, closed: boolean) => string
  pollResult: (option: string, percent: number) => string
  pollVotes: (count: number) => string
}

export interface BubbleReadingInput {
  speaker: string
  when: string
  /** The reply quote's own label, which the bubble's label replaces. */
  replyQuote: string | null
  tokens: readonly ChatBodyToken[]
  embeds: readonly SpokenEmbed[]
  poll: PollDTO | null
  pollVotable: boolean
  attachmentCount: number
  reactions: readonly ReactionSummaryDTO[]
}

const SENTENCE_END = /[.!?…:;。！？]$/

function joinSentences(parts: readonly (string | null)[]): string {
  let out = ""
  for (const part of parts) {
    const text = part?.trim() ?? ""
    if (text.length === 0) continue
    out = out.length === 0 ? text : `${out}${SENTENCE_END.test(out) ? " " : ". "}${text}`
  }
  return out
}

function spokenBody(
  tokens: readonly ChatBodyToken[],
  embeds: readonly SpokenEmbed[],
  copy: BubbleReadingCopy,
): string {
  const byUrl = new Map(embeds.map((embed) => [embed.url, embed]))
  const said = new Set<string>()
  const words = tokens.map((token) => {
    if (token.kind !== "link") return token.text
    const embed = byUrl.get(token.text)
    if (!embed) return token.text
    if (said.has(embed.url)) return ""
    said.add(embed.url)
    return copy.embed(embed.kind, embed.name)
  })
  return words.join("").replace(/\s+/g, " ").trim()
}

function spokenPoll(poll: PollDTO, votable: boolean, copy: BubbleReadingCopy): string {
  const { showResults } = pollInteractivity({
    closed: poll.closed,
    disabled: !votable,
    myVote: poll.myVote,
  })
  const options = poll.options.map((option) =>
    showResults
      ? copy.pollResult(option.text, pollPercent(option.count, poll.totalVoters))
      : option.text,
  )
  return joinSentences([
    `${copy.pollKind(poll.anonymous, poll.closed)}: ${poll.question}`,
    options.join(", "),
    copy.pollVotes(poll.totalVoters),
  ])
}

function spokenReactions(
  reactions: readonly ReactionSummaryDTO[],
  copy: BubbleReadingCopy,
): string | null {
  const chips = buildReactionChipModel(reactions)
  if (chips.length === 0) return null
  return copy.reactions(chips.map((chip) => copy.reaction(chip.emoji, chip.count)).join(", "))
}

/**
 * Everything a native bubble says as one element: VoiceOver and TalkBack read the bubble's label in place
 * of its children, so the quote, the text as drawn (a link shown as a card is said by the card's name),
 * the attachments and the reactions must all be in it, in the order they are drawn.
 */
export function bubbleReading(input: BubbleReadingInput, copy: BubbleReadingCopy): string {
  return joinSentences([
    copy.whoWhen(input.speaker, input.when),
    input.replyQuote,
    input.poll
      ? spokenPoll(input.poll, input.pollVotable, copy)
      : spokenBody(input.tokens, input.embeds, copy),
    input.attachmentCount > 0 ? copy.attachments(input.attachmentCount) : null,
    spokenReactions(input.reactions, copy),
  ])
}

/**
 * The web bubble's hidden lead line: the page reads the bubble's own content, so this adds only who and
 * when, and only the time when the sender's name is already drawn above the bubble.
 */
export function bubbleLeadLine(
  input: { speaker: string; when: string; nameShown: boolean },
  copy: Pick<BubbleReadingCopy, "whoWhen">,
): string {
  return input.nameShown ? input.when : copy.whoWhen(input.speaker, input.when)
}

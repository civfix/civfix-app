import { describe, expect, it } from "vitest"
import type { PollDTO, ReactionSummaryDTO } from "@civfix/contract"
import {
  bubbleLeadLine,
  bubbleReading,
  type BubbleReadingCopy,
  type BubbleReadingInput,
} from "../bubbleReading"
import { tokenizeChatBody } from "../chatLinks"

const copy: BubbleReadingCopy = {
  whoWhen: (name, time) => `${name}, ${time}`,
  embed: (kind, name) => (name ? `${kind}: ${name}` : `${kind} link`),
  attachments: (count) => (count === 1 ? "1 attachment" : `${count} attachments`),
  reaction: (emoji, count) => `${emoji} ${count}`,
  reactions: (list) => `Reactions: ${list}`,
  pollKind: (anonymous, closed) =>
    [anonymous ? "Anonymous poll" : "Poll", closed ? "Final results" : null]
      .filter((part): part is string => part !== null)
      .join(", "),
  pollResult: (option, percent) => `${option}: ${percent} percent`,
  pollVotes: (count) => `${count} votes`,
}

const url = "https://civfix.org/pin/r1"

function input(over: Partial<BubbleReadingInput> & { body?: string } = {}): BubbleReadingInput {
  const { body = "running 10 late", ...rest } = over
  return {
    speaker: "Rosa",
    when: "Yesterday, 8:34 PM",
    replyQuote: null,
    tokens: tokenizeChatBody(body, {}),
    embeds: [],
    poll: null,
    pollVotable: true,
    attachmentCount: 0,
    reactions: [],
    ...rest,
  }
}

const reaction = (emoji: ReactionSummaryDTO["emoji"], count: number): ReactionSummaryDTO => ({
  emoji,
  count,
  mine: false,
})

describe("a native bubble's spoken reading", () => {
  it("says who and when, then the text", () => {
    expect(bubbleReading(input(), copy)).toBe("Rosa, Yesterday, 8:34 PM. running 10 late")
  })

  it("reads in drawn order: quote, text, the reactions inside the bubble, attachments below", () => {
    const reading = bubbleReading(
      input({
        replyQuote: "In reply to Sam: where are you?",
        attachmentCount: 2,
        reactions: [reaction("heart", 1), reaction("like", 3)],
      }),
      copy,
    )
    expect(reading).toBe(
      "Rosa, Yesterday, 8:34 PM. In reply to Sam: where are you? running 10 late. Reactions: like 3, heart 1. 2 attachments",
    )
  })

  it("says a link shown as a card by the card's name, where the link sat", () => {
    const reading = bubbleReading(
      input({
        body: `on our route: ${url} fixed?`,
        embeds: [{ url, kind: "report", name: "Pothole on Main" }],
      }),
      copy,
    )
    expect(reading).toBe("Rosa, Yesterday, 8:34 PM. on our route: report: Pothole on Main fixed?")
  })

  it("says the card's kind until its name has loaded, and a repeated link once", () => {
    const reading = bubbleReading(
      input({ body: `${url} ${url}`, embeds: [{ url, kind: "report", name: null }] }),
      copy,
    )
    expect(reading).toBe("Rosa, Yesterday, 8:34 PM. report link")
  })

  it("keeps a link that has no card as the link", () => {
    const other = "https://example.org/a"
    expect(bubbleReading(input({ body: `see ${other}` }), copy)).toContain(`see ${other}`)
  })

  it("says a poll's kind, question, options and votes in place of the text", () => {
    const poll: PollDTO = {
      question: "Saturday or Sunday?",
      anonymous: false,
      closed: false,
      allowMultiple: false,
      myVote: [],
      totalVoters: 4,
      options: [
        { idx: 0, text: "Saturday", count: 3, mine: false },
        { idx: 1, text: "Sunday", count: 1, mine: false },
      ],
    }
    expect(bubbleReading(input({ poll }), copy)).toBe(
      "Rosa, Yesterday, 8:34 PM. Poll: Saturday or Sunday? Saturday, Sunday. 4 votes",
    )
    expect(bubbleReading(input({ poll: { ...poll, myVote: [0] } }), copy)).toBe(
      "Rosa, Yesterday, 8:34 PM. Poll: Saturday or Sunday? Saturday: 75 percent, Sunday: 25 percent. 4 votes",
    )
  })

  it("collapses line breaks into one spoken run", () => {
    expect(bubbleReading(input({ body: "on my way\n\nbringing bags" }), copy)).toBe(
      "Rosa, Yesterday, 8:34 PM. on my way bringing bags",
    )
  })
})

describe("the web bubble's hidden lead line", () => {
  it("says who and when when no name is drawn", () => {
    expect(bubbleLeadLine({ speaker: "You", when: "Today, 9:00 AM", nameShown: false }, copy)).toBe(
      "You, Today, 9:00 AM",
    )
  })

  it("says only the time under a drawn sender name, so the name is not read twice", () => {
    expect(bubbleLeadLine({ speaker: "Rosa", when: "Today, 9:00 AM", nameShown: true }, copy)).toBe(
      "Today, 9:00 AM",
    )
  })
})

import { useMemo } from "react"
import { useT } from "../../i18n"
import type { BubbleReadingCopy } from "./bubbleReading"
import type { CivfixLinkKind } from "./civfixLinks"

export function useBubbleReadingCopy(): BubbleReadingCopy {
  const { t } = useT("conversation")
  const { t: tReactions } = useT("conversation-reactions")
  const { t: tPolls } = useT("conversation-polls")
  return useMemo<BubbleReadingCopy>(() => {
    const named = (kind: CivfixLinkKind, name: string): string => {
      switch (kind) {
        case "report":
          return t("bubble.a11y_embed.report", { name })
        case "event":
          return t("bubble.a11y_embed.event", { name })
        case "post":
          return t("bubble.a11y_embed.post", { name })
        case "person":
          return t("bubble.a11y_embed.person", { name })
        case "org":
          return t("bubble.a11y_embed.org", { name })
      }
    }
    const unnamed = (kind: CivfixLinkKind): string => {
      switch (kind) {
        case "report":
          return t("bubble.a11y_embed_unnamed.report")
        case "event":
          return t("bubble.a11y_embed_unnamed.event")
        case "post":
          return t("bubble.a11y_embed_unnamed.post")
        case "person":
          return t("bubble.a11y_embed_unnamed.person")
        case "org":
          return t("bubble.a11y_embed_unnamed.org")
      }
    }
    return {
      whoWhen: (name, time) => t("bubble.a11y_who_when", { name, time }),
      embed: (kind, name) => (name ? named(kind, name) : unnamed(kind)),
      attachments: (count) => t("bubble.a11y_attachments", { count }),
      reaction: (emoji, count) =>
        t("bubble.a11y_reaction", { label: tReactions(`label.${emoji}`), count }),
      reactions: (list) => t("bubble.a11y_reactions", { list }),
      pollKind: (anonymous, closed) =>
        [
          anonymous ? tPolls("anonymous_poll") : tPolls("poll"),
          closed ? tPolls("final_results") : null,
        ]
          .filter((part): part is string => part !== null)
          .join(", "),
      pollResult: (option, percent) => tPolls("result_a11y", { option, percent }),
      pollVotes: (count) => tPolls("votes", { count }),
    }
  }, [t, tReactions, tPolls])
}

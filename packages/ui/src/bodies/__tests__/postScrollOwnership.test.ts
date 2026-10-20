import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const read = (relative: string): string => readFileSync(new URL(relative, import.meta.url), "utf8")

const code = (source: string): string =>
  source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")

const BODIES = {
  "SavedPostsBody.tsx": { source: code(read("../SavedPostsBody.tsx")), container: "FlatList" },
}

describe("the post surfaces own their scroll", () => {
  for (const [name, { source, container }] of Object.entries(BODIES)) {
    it(`${name} takes its ${container} from useScrollHost`, () => {
      expect(source).toMatch(/import \{ useScrollHost \} from "\.\.\/shell\/ScrollHost"/)
      expect(source).toMatch(new RegExp(`const \\{ ${container} \\} = useScrollHost\\(\\)`))
    })

    it(`${name} does not reach past the seam to react-native's own scrollables`, () => {
      const rnImport = /import \{([^}]*)\} from "react-native"/.exec(source)?.[1] ?? ""
      expect(rnImport).not.toMatch(/\bScrollView\b/)
      expect(rnImport).not.toMatch(/\bFlatList\b/)
    })

    it(`${name} splits flex between the container and its content`, () => {
      expect(source).toMatch(/style=\{styles\.root\}/)
      expect(source).toMatch(/contentContainerStyle=\{styles\.content\}/)
      expect(/\broot:\s*\{([^{}]*)\}/.exec(source)?.[1]).toMatch(/flex: 1/)
      expect(/\bcontent:\s*\{([^{}]*)\}/.exec(source)?.[1]).toMatch(/flexGrow: 1/)
    })
  }

  it("pages SavedPostsBody on end-reached and offers a retry when a page fails", () => {
    const source = BODIES["SavedPostsBody.tsx"].source
    expect(source).toMatch(/onEndReached=\{loadMore\}/)
    expect(source).toMatch(/if \(hasNextPage && !isFetchingNextPage\) void fetchNextPage\(\)/)
    expect(source).toMatch(/ListFooterComponent=\{footer\}/)
    expect(source).toMatch(/isFetchNextPageError \?[\s\S]*?onRetry=\{loadMore\}/)
  })

  it("has no non-scrolling branch left", () => {
    for (const [name, { source }] of Object.entries(BODIES)) {
      expect(source, `${name} still renders a plain View root`).not.toMatch(
        /<View\s+style=\{styles\.root\}/,
      )
    }
  })
})

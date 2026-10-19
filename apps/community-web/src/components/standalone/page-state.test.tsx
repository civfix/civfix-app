import { describe, expect, it } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"

import { PageState } from "./page-state"

describe("PageState", () => {
  it("gives the standalone page its one h1, whatever state it is in", () => {
    const html = renderToStaticMarkup(<PageState title="Link expired" body="Open the newest email." />)
    expect(html).toMatch(/<h1[^>]*>Link expired<\/h1>/)
    expect(html).toMatch(/<p[^>]*>Open the newest email\.<\/p>/)
  })

  it("announces a state change only when asked to", () => {
    expect(renderToStaticMarkup(<PageState title="Done" live />)).toContain('aria-live="polite"')
    expect(renderToStaticMarkup(<PageState title="Done" />)).not.toContain("aria-live")
  })
})

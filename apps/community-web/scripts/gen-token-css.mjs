// Writes src/styles/tokens.generated.css from @civfix/tokens, so the web host never re-types a token hex
// by hand; design-css-tokens.test.ts fails when the committed file and the tokens disagree.
import { writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { tokenStylesheet } from "@civfix/tokens/css"

const out = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "styles", "tokens.generated.css")
writeFileSync(out, tokenStylesheet())
console.log(`wrote ${out}`)

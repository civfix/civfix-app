import { SafeHttpsLinkSchema } from "@civfix/contract"

/**
 * A link a person may follow out of civfix: https only, no credentials, no IP literal. The server only checks
 * the https prefix for some fields (an organization's website), so every outward link is gated here too.
 */
export function safeHttpsLink(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null
  const parsed = SafeHttpsLinkSchema.safeParse(value)
  return parsed.success ? parsed.data : null
}

export function safeDonationUrl(value: string | null | undefined): string | null {
  return safeHttpsLink(value)
}

export function donationUrlHost(url: string): string {
  return new URL(url).hostname.replace(/^www\./, "")
}

import { PRIVACY_CONTACT_EMAIL as LEGAL_CONTACT_EMAIL } from "@civfix/ui/helpers"

export function LegalContactLink() {
  return <a href={`mailto:${LEGAL_CONTACT_EMAIL}`}>{LEGAL_CONTACT_EMAIL}</a>
}

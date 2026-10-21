import { tokens } from "@civfix/tokens"

/**
 * The app's `OrgLogo` in DOM: a rounded square at every size (a person is a circle), the first letter of the
 * name on the quiet fill when there is no logo. The corner scales down with the mark, or a 20pt logo reads
 * as a circle.
 */
export function ConsoleOrgLogo({ name, logoUrl, size }: { name: string; logoUrl: string | null | undefined; size: number }) {
  return (
    <span
      aria-hidden
      className="relative inline-flex shrink-0 items-center justify-center overflow-hidden border border-console-line bg-console-surface-alt font-semibold text-console-ink-2"
      style={{
        width: size,
        height: size,
        borderRadius: Math.min(tokens.radius.md, Math.round(size * 0.22)),
        fontSize: size * 0.5,
      }}
    >
      {name.trim().charAt(0).toUpperCase()}
      {logoUrl ? (
        <span
          className="absolute inset-0 bg-console-surface-alt bg-cover bg-center"
          style={{ backgroundImage: `url(${JSON.stringify(logoUrl)})` }}
        />
      ) : null}
    </span>
  )
}

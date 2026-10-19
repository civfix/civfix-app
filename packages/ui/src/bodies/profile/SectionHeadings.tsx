import React from "react"
import { Text } from "../../typography"
import { SectionHeader } from "../../primitives/SectionHeader"
import { useSectionStyles } from "./sectionStyles"

// Heading levels (see `theme/webAffordances.headingLevel`): the profile panel's own title ("You" / the
// person's name) is level 1, a section of it is level 2, and a "Hosting" group inside a section is level 3.
// Without explicit levels RNW renders them all as peer <h1>s.
export function ProfileSectionHeader({ children, inline = false }: { children: string; inline?: boolean }) {
  const sectionStyles = useSectionStyles()
  return <SectionHeader title={children} style={inline ? null : sectionStyles.sectionGap} />
}

export function SubHead({ label, count }: { label: string; count?: number }) {
  const sectionStyles = useSectionStyles()
  return (
    <SectionHeader
      title={label}
      level={3}
      style={sectionStyles.subhead}
      trailing={
        count != null ? (
          <Text variant="footnote" numeric>
            {count}
          </Text>
        ) : null
      }
    />
  )
}

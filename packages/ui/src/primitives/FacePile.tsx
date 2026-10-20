import React from "react"
import { View } from "react-native"
import { makeThemedStyles } from "../theme"
import { Text } from "../typography"
import { Avatar } from "./Avatar"
import { AVATAR_SIZE } from "./PersonRow"

export interface FacePilePerson {
  id: string
  name: string
  avatarUrl?: string | null
  avatar?: readonly [string, string] | null
}

/**
 * Who is in, at a glance: up to three 24pt faces (ringed in the ground so they overlap cleanly) and one
 * footnote line beside them. The event page's going line and every slot row draw people this way.
 */
export function FacePile({ people, label }: { people: readonly FacePilePerson[]; label: string }) {
  const styles = useStyles()
  return (
    <View style={styles.row}>
      {people.length > 0 ? (
        <View style={styles.faces}>
          {people.map((person, index) => (
            <View key={person.id} style={[styles.ring, index === 0 ? null : styles.overlap]}>
              <Avatar
                name={person.name}
                seed={person.id}
                photoUrl={person.avatarUrl ?? null}
                gradient={person.avatar ?? null}
                size={AVATAR_SIZE.inline}
                decorative
              />
            </View>
          ))}
        </View>
      ) : null}
      <Text variant="footnote" numeric style={styles.label} numberOfLines={1}>
        {label}
      </Text>
    </View>
  )
}

const useStyles = makeThemedStyles((t) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.space["1"],
  },
  faces: {
    flexDirection: "row",
    marginLeft: -t.space.hair,
  },
  ring: {
    borderRadius: t.radius.pill,
    borderWidth: 2,
    borderColor: t.colors.bg,
  },
  overlap: {
    marginLeft: -t.space["2"],
  },
  label: {
    flexShrink: 1,
    color: t.colors.text2,
  },
}))

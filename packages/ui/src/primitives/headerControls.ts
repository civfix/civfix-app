import type { IconSize } from "../typography/Icon"

/**
 * One back and toolbar affordance everywhere: a bare glyph on a 44pt box. Only a control floating over the
 * map or a photo draws a surface circle (IconButton `surface="overlay"`).
 */
export const HEADER_CONTROL_SIZE = 44
export const HEADER_GLYPH_SIZE = "lg" satisfies IconSize
export const HEADER_AVATAR_SIZE = 32
export const HEADER_CONTROL_RADIUS = HEADER_CONTROL_SIZE / 2

/** Over the map the avatar fills the 44pt surface circle less a 2pt ring, the avatar scale's 40 step. */
export const HEADER_BADGED_AVATAR_SIZE = 40

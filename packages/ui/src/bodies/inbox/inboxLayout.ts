import { Platform } from "react-native"
import { space } from "../../theme"
import { AVATAR_SIZE } from "../../primitives/PersonRow"

export const ROW_GUTTER = space["4"]
export const ROW_GAP = space["3"]
export const ROW_AVATAR = AVATAR_SIZE.row

export const IS_WEB = Platform.OS === "web"

import { useEffect } from "react"
import { useDroppedPin } from "../map/droppedPinStore"
import { useNavStore } from "../nav"
import { useFirstRunStore } from "./firstRunStore"

/**
 * The hint teaches two things a person then does: open a pin, or drop one. Once they have done either it has
 * done its job, so it retires instead of waiting for the close button. Mounted by both shells, which stay
 * mounted while a preview covers the hint.
 */
export function useRetireMapHintOnUse(): void {
  const seen = useFirstRunStore((s) => s.mapHintSeen)
  const dismiss = useFirstRunStore((s) => s.dismissMapHint)
  const dropped = useDroppedPin((s) => s.pin !== null)
  const opened = useNavStore((s) => s.stack.some((entry) => entry.kind === "pin" || entry.kind === "cleanup"))
  useEffect(() => {
    if (!seen && (dropped || opened)) dismiss()
  }, [seen, dropped, opened, dismiss])
}

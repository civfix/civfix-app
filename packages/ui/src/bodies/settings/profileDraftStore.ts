import { create } from "zustand"
import { registerViewerScopedDrafts } from "../../viewerScope"
import type { ProfileDraft } from "./profileEditorModel"

/**
 * Unsaved Edit profile drafts, per account, for as long as the app runs. Leaving the form keeps what was typed
 * instead of asking "Discard changes?" on the way out: coming back restores it, and Discard is one tap on the
 * form itself (undo over confirm). Not persisted: a reload starts from what is saved.
 */
interface ProfileDraftState {
  drafts: Record<string, ProfileDraft>
  keep: (userId: string, draft: ProfileDraft) => void
  drop: (userId: string) => void
}

export const useProfileDraftStore = create<ProfileDraftState>((set) => ({
  drafts: {},
  keep: (userId, draft) => set((s) => ({ drafts: { ...s.drafts, [userId]: draft } })),
  drop: (userId) =>
    set((s) => {
      const { [userId]: _dropped, ...rest } = s.drafts
      return { drafts: rest }
    }),
}))

registerViewerScopedDrafts(useProfileDraftStore, {
  discard: () => useProfileDraftStore.setState({ drafts: {} }),
})

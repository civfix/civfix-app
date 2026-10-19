import { makeThemedStyles } from "../../theme"

export const GALLERY_ASPECT_RATIO = 16 / 10

export const useGalleryStyles = makeThemedStyles((t) => ({
  gallery: {
    marginTop: t.space["4"],
  },
  heroWrap: {
    position: "relative",
  },
  heroMedia: {
    width: "100%",
  },
  heroPress: {
    borderRadius: t.radius.lg,
  },
  photoReportBtn: {
    position: "absolute",
    top: t.space["2"],
    right: t.space["2"],
    width: 30,
    height: 30,
    borderRadius: t.radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: t.colors.scrim,
  },
  stripScroll: {
    marginTop: t.space["2"],
  },
  strip: {
    flexDirection: "row",
    gap: t.space["2"],
    paddingVertical: t.space.hair,
  },
  thumb: {
    width: 64,
    height: 48,
    borderRadius: t.radius.md,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: t.colors.separator,
    backgroundColor: t.colors.fill,
  },
  thumbActive: {
    borderColor: t.colors.action,
  },
  thumbImg: {
    width: "100%",
    height: "100%",
  },
  thumbVideoBadge: {
    position: "absolute",
    right: 3,
    bottom: 3,
    width: 18,
    height: 18,
    borderRadius: t.radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: t.colors.scrim,
  },
  thumbStatus: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: t.colors.fill,
    borderColor: t.colors.separator,
  },

  statusHero: {
    width: "100%",
    aspectRatio: GALLERY_ASPECT_RATIO,
    borderRadius: t.radius.lg,
    backgroundColor: t.colors.fill,
    alignItems: "center",
    justifyContent: "center",
    gap: t.space["2"],
  },
  statusHeroText: {
    ...t.type.footnoteStrong,
    color: t.colors.text2,
  },

  processingBlock: {
    width: "100%",
    aspectRatio: GALLERY_ASPECT_RATIO,
    borderRadius: t.radius.lg,
    backgroundColor: t.colors.fill,
    borderWidth: 1.5,
    borderColor: t.colors.separator,
    alignItems: "center",
    justifyContent: "center",
    gap: t.space["2"],
    paddingHorizontal: t.space["5"],
  },
  processingTitle: {
    ...t.type.headline,
    color: t.colors.text,
    textAlign: "center",
  },
  processingBody: {
    ...t.type.caption,
    color: t.colors.text3,
    textAlign: "center",
  },
}))

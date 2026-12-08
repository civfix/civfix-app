import { describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import type * as ReactNative from "react-native"
import { Text, View } from "react-native"
import { I18nProvider } from "../../../i18n"
import { ConvoBar, type ConvoContext } from "../ConvoBar"
import type { ConvoMeta } from "../conversationModel"

vi.mock("../../../typography", async () => {
  const { Text: RNText } = await vi.importActual<typeof ReactNative>("react-native")
  return { Text: RNText, Icon: () => null, iconMap: {} }
})
// The primitives barrel pulls in native-only modules; the bar draws none of these with a mark given.
vi.mock("../../../primitives", () => ({
  ThreadAvatar: () => null,
  PopoverMenu: () => null,
  SecondaryButton: () => null,
}))

const dm: ConvoMeta = { kind: "dm", title: "Rosa Delgado", members: 2, roomId: "r1", peerId: "u1" }
const reportRoom: ConvoMeta = { kind: "report", title: "Report chat", members: 4, roomId: "r2" }

function renderBar(meta: ConvoMeta, context: ConvoContext | null) {
  render(
    <I18nProvider locale="en">
      <ConvoBar
        meta={meta}
        onBack={() => {}}
        onTitlePress={() => {}}
        context={context}
        mark={<View />}
      />
    </I18nProvider>,
  )
}

describe("the header's title control says the context line", () => {
  it("speaks a plain context after the name", () => {
    renderBar(dm, "Online")
    expect(screen.getByRole("button", { name: "Rosa Delgado, Online, open profile" })).toBeTruthy()
  })

  it("speaks a composed line by its plain-text reading", () => {
    renderBar(reportRoom, {
      node: <Text>Resolved · Pothole</Text>,
      label: "Resolved, Pothole",
    })
    expect(
      screen.getByRole("button", { name: "Report chat, Resolved, Pothole, open chat info" }),
    ).toBeTruthy()
    expect(screen.getByText("Resolved · Pothole")).toBeTruthy()
  })

  it("says only the name when there is no context", () => {
    renderBar(dm, null)
    expect(screen.getByRole("button", { name: "Rosa Delgado, open profile" })).toBeTruthy()
  })
})

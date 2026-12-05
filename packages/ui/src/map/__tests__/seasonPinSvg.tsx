import type { ReactNode } from "react"

// react-native-svg resolves to its native build under vitest; plain SVG elements keep the box and colors readable.
type ShapeProps = { fill?: string; stroke?: string; children?: ReactNode }

const shape =
  (Tag: "path" | "circle" | "rect" | "g" | "line") =>
  ({ fill, stroke, children }: ShapeProps) => (
    <Tag fill={fill} stroke={stroke}>
      {children}
    </Tag>
  )

function Svg({
  width,
  height,
  viewBox,
  children,
}: {
  width?: number
  height?: number
  viewBox?: string
  children?: ReactNode
}) {
  return (
    <svg width={width} height={height} viewBox={viewBox}>
      {children}
    </svg>
  )
}

/** The module `vi.mock("react-native-svg", ...)` returns. */
export const seasonPinSvgModule = {
  default: Svg,
  Path: shape("path"),
  Circle: shape("circle"),
  Rect: shape("rect"),
  G: shape("g"),
  Line: shape("line"),
}

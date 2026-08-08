import type { DutyEventKind } from './model'

export type GlyphPath = readonly (readonly [x: number, y: number])[]

/**
 * The check-engine silhouette used by the power-up and power-down roadside
 * markers: a cylinder head on the top left, an angled oil filler neck on the
 * top right, a belt pulley on the left, and a mounting foot on the right.
 * Points are pixel offsets from the glyph centre.
 */
const enginePath: GlyphPath = [
  [-7.5, -7.5],
  [-2.5, -7.5],
  [-2.5, -3],
  [1, -3],
  [3.5, -7.5],
  [7, -7.5],
  [7, -3],
  [9.5, -3],
  [9.5, 1.5],
  [11, 1.5],
  [11, 5.5],
  [7, 5.5],
  [7, 7.5],
  [-4, 7.5],
  [-4, 3],
  [-11, 3],
  [-11, -3],
  [-7.5, -3],
  [-7.5, -7.5],
]

const powerDownSlash: GlyphPath = [
  [-11, -9],
  [11, 9],
]

/** Cog spokes for the diagnostic and malfunction badges. */
function cogSpokes(
  inner: number,
  outer: number,
  count = 8,
): readonly GlyphPath[] {
  return Array.from({ length: count }, (_value, index) => {
    const angle = (index * Math.PI * 2) / count + Math.PI / 8
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    return [
      [inner * cos, inner * sin],
      [outer * cos, outer * sin],
    ] as const
  })
}

export interface EventGlyph {
  color: string
  strokeWidth: number
  paths: readonly GlyphPath[]
  /** Circular hub drawn under the strokes, omitted when the radius is zero. */
  hub: { r: number; fill: string; stroke: string; strokeWidth: number } | null
}

export const eventGlyphs: Record<DutyEventKind, EventGlyph> = {
  'power-up': {
    color: '#1a9c46',
    strokeWidth: 1.8,
    paths: [enginePath],
    hub: null,
  },
  'power-down': {
    color: '#e02020',
    strokeWidth: 1.8,
    paths: [enginePath, powerDownSlash],
    hub: null,
  },
  diagnostic: {
    color: '#1f4bd8',
    strokeWidth: 6,
    paths: cogSpokes(3, 9.5),
    hub: { r: 6.5, fill: '#1f4bd8', stroke: 'none', strokeWidth: 0 },
  },
  malfunction: {
    color: '#f0a12e',
    strokeWidth: 4,
    paths: cogSpokes(6.5, 10.5),
    hub: { r: 7, fill: 'none', stroke: '#f0a12e', strokeWidth: 3.5 },
  },
}

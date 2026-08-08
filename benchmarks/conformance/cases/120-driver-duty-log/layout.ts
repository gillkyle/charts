import { dayDurationSeconds, dutyStatuses } from './model'
import type { DutyStatus } from './model'

export const laneCount = dutyStatuses.length

const caseMargin = {
  top: 84,
  right: 100,
  bottom: 52,
  left: 68,
}

/** Catalog cards drop the gutter and header, so the grid can fill the card. */
const previewMargin = {
  top: 10,
  right: 10,
  bottom: 10,
  left: 10,
}

/**
 * A printed log sheet's rows are a fixed height. Capping the lane keeps the
 * grid's proportions instead of stretching it down a tall container.
 */
export const maxLaneHeight = 40

/** Fraction of a lane between its upper rule and the status trace. */
export const statusTraceOffset = 0.225
/** Quarter-hour ticks stand on the lane's lower rule. */
export const quarterTickBase = 0.925
export const quarterTickLength = 0.5
/** The half-hour tick is drawn taller than its neighbours. */
export const halfHourTickLength = 0.62

export const laneOf: Record<DutyStatus, number> = {
  OFF: 0,
  SB: 1,
  D: 2,
  ON: 3,
}

export function traceY(status: DutyStatus): number {
  return laneOf[status] + statusTraceOffset
}

/**
 * Resolves the plot box, then converts the fixed pixel offsets a printed log
 * sheet uses into the data units the chart scales consume, so glyph, gutter,
 * and annotation geometry stays stable while the grid stretches horizontally.
 */
export function dutyLogUnits(width: number, height: number, detailed = true) {
  const base = detailed ? caseMargin : previewMargin
  const plotWidth = Math.max(1, width - base.left - base.right)
  const available = Math.max(1, height - base.top - base.bottom)
  const plotHeight = Math.min(available, maxLaneHeight * laneCount)
  const slack = (available - plotHeight) / 2

  return {
    margin: {
      ...base,
      top: base.top + slack,
      bottom: base.bottom + slack,
    },
    plotWidth,
    plotHeight,
    laneHeight: plotHeight / laneCount,
    x: (pixels: number) => (pixels * dayDurationSeconds) / plotWidth,
    y: (pixels: number) => (pixels * laneCount) / plotHeight,
  }
}

export type DutyLogUnits = ReturnType<typeof dutyLogUnits>

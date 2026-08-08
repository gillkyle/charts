import { defineChart, dot, link, text } from '@tanstack/charts'
import { decorative } from '@tanstack/charts/mark/decorative'
import { scaleLinear } from 'd3-scale'
import { eventGlyphs } from './glyphs'
import {
  dutyLogUnits,
  halfHourTickLength,
  laneCount,
  quarterTickBase,
  quarterTickLength,
  traceY,
} from './layout'
import {
  dayDurationSeconds,
  dutyEvents,
  dutySegments,
  dutyStatusColors,
  dutyStatuses,
  dutyStatusTotals,
  formatClock,
  gridColor,
  hourLabel,
  intermediateLogTimes,
  onDutyTotal,
  segmentLabel,
} from './model'
import { tanstackCase } from '../../shared/mount'
import type { DutyLogUnits } from './layout'
import type { DutyEvent, DutySegment, DutyStatus } from './model'
import type { ConformanceInput } from '../../types'

interface StrokeRow {
  id: string
  x1: number
  y1: number
  x2: number
  y2: number
  stroke: string
  strokeWidth: number
}

interface RunRow extends StrokeRow {
  segment: DutySegment
}

interface HubRow {
  id: string
  x: number
  y: number
}

interface LabelRow {
  id: string
  x: number
  y: number
  text: string
  fill: string
  dx: number
  dy: number
  anchor: 'start' | 'middle' | 'end'
}

const traceWidth = 2.8
const gridWidth = 1

export const driverDutyLogDefinition = (input: ConformanceInput) =>
  defineChart(({ width, height, theme }) => {
    const detailed = input.preview !== true
    const units = dutyLogUnits(width, height, detailed)
    const ink = theme.foreground
    const statusColor = (status: DutyStatus) =>
      status === 'SB' ? ink : dutyStatusColors[status]

    const strokes = (id: string, rows: readonly StrokeRow[], dash?: string) =>
      link(rows, {
        id,
        x1: 'x1',
        y1: 'y1',
        x2: 'x2',
        y2: 'y2',
        key: 'id',
        stroke: (row: StrokeRow) => row.stroke,
        strokeWidth: (row: StrokeRow) => row.strokeWidth,
        strokeOpacity: 1,
        ...(dash ? { strokeDasharray: dash } : {}),
      })

    const labels = (
      id: string,
      rows: readonly LabelRow[],
      fontSize: number,
      fontWeight?: number,
    ) =>
      text(rows, {
        id,
        x: 'x',
        y: 'y',
        text: 'text',
        key: 'id',
        fill: (row: LabelRow) => row.fill,
        dx: (row: LabelRow) => row.dx,
        dy: (row: LabelRow) => row.dy,
        anchor: (row: LabelRow) => row.anchor,
        fontSize,
        ...(fontWeight ? { fontWeight } : {}),
      })

    /** Catalog cards drop the sheet's fine print; the case page keeps it. */
    const detail = detailed
      ? [
          decorative(strokes('duty-quarter-ticks', quarterTickRows())),
          decorative(
            strokes('duty-intermediate-logs', intermediateLogRows(ink)),
          ),
          ...hubMarks(units),
          decorative(strokes('duty-event-glyphs', glyphStrokeRows(units))),
          decorative(strokes('duty-gutter-rule', gutterRuleRows(units, ink))),
          decorative(labels('duty-hour-labels', hourLabelRows(ink), 13)),
          decorative(
            labels('duty-gutter-labels', gutterLabelRows(statusColor, ink), 13),
          ),
          decorative(
            labels('duty-segment-labels', segmentLabelRows(ink), 12, 700),
          ),
          decorative(labels('duty-rate-labels', rateLabelRows(), 11)),
        ]
      : []

    return {
      marks: [
        decorative(strokes('duty-grid', gridRows(detailed ? 1 : 6))),
        decorative(strokes('duty-engine-rules', engineRuleRows(), '7 5')),
        decorative(strokes('duty-risers', riserRows(statusColor))),
        strokes('duty-runs', runRows(statusColor)),
        decorative(strokes('duty-diagnostic-rule', diagnosticRuleRows())),
        ...detail,
      ],
      x: {
        scale: scaleLinear().domain([0, dayDurationSeconds]),
        grid: false,
        axis: false,
      },
      y: {
        scale: scaleLinear().domain([laneCount, 0]),
        grid: false,
        axis: false,
      },
      margin: units.margin,
    }
  })

function gridRows(hourStep: number): readonly StrokeRow[] {
  const rows: StrokeRow[] = []
  for (let hour = 0; hour <= 24; hour += hourStep) {
    const x = hour * 3_600
    rows.push({
      id: `hour-${hour}`,
      x1: x,
      y1: 0,
      x2: x,
      y2: laneCount,
      stroke: gridColor,
      strokeWidth: gridWidth,
    })
  }
  for (let lane = 0; lane <= laneCount; lane += 1) {
    rows.push({
      id: `lane-${lane}`,
      x1: 0,
      y1: lane,
      x2: dayDurationSeconds,
      y2: lane,
      stroke: gridColor,
      strokeWidth: gridWidth,
    })
  }
  return rows
}

function quarterTickRows(): readonly StrokeRow[] {
  const rows: StrokeRow[] = []
  for (let lane = 0; lane < laneCount; lane += 1) {
    for (let hour = 0; hour < 24; hour += 1) {
      for (let quarter = 1; quarter <= 3; quarter += 1) {
        const x = (hour + quarter / 4) * 3_600
        const length = quarter === 2 ? halfHourTickLength : quarterTickLength
        rows.push({
          id: `quarter-${lane}-${hour}-${quarter}`,
          x1: x,
          y1: lane + quarterTickBase,
          x2: x,
          y2: lane + quarterTickBase - length,
          stroke: gridColor,
          strokeWidth: gridWidth,
        })
      }
    }
  }
  return rows
}

function eventRule(event: DutyEvent, strokeWidth: number): StrokeRow {
  return {
    id: `event-rule-${event.id}`,
    x1: event.at,
    y1: 0,
    x2: event.at,
    y2: laneCount,
    stroke: eventGlyphs[event.kind].color,
    strokeWidth,
  }
}

function engineRuleRows(): readonly StrokeRow[] {
  return dutyEvents
    .filter((event) => event.kind === 'power-up' || event.kind === 'power-down')
    .map((event) => eventRule(event, 1.4))
}

function diagnosticRuleRows(): readonly StrokeRow[] {
  return dutyEvents
    .filter((event) => event.kind === 'diagnostic')
    .map((event) => eventRule(event, 2))
}

function runRows(
  statusColor: (status: DutyStatus) => string,
): readonly RunRow[] {
  return dutySegments.map((segment) => ({
    id: `run-${segment.id}`,
    x1: segment.start,
    y1: traceY(segment.status),
    x2: segment.end,
    y2: traceY(segment.status),
    stroke: statusColor(segment.status),
    strokeWidth: traceWidth,
    segment,
  }))
}

function riserRows(
  statusColor: (status: DutyStatus) => string,
): readonly StrokeRow[] {
  return dutySegments.slice(0, -1).map((segment, index) => {
    const next = dutySegments[index + 1]!
    return {
      id: `riser-${segment.id}`,
      x1: segment.end,
      y1: traceY(segment.status),
      x2: segment.end,
      y2: traceY(next.status),
      stroke: statusColor(segment.status),
      strokeWidth: traceWidth,
    }
  })
}

function intermediateLogRows(ink: string): readonly StrokeRow[] {
  return intermediateLogTimes.map((at, index) => ({
    id: `intermediate-${index}`,
    x1: at,
    y1: traceY('D') - 0.16,
    x2: at,
    y2: traceY('D') + 0.16,
    stroke: ink,
    strokeWidth: 2,
  }))
}

function glyphCenter(event: DutyEvent, units: DutyLogUnits): number {
  return event.kind === 'malfunction' ? -units.y(39) : laneCount + units.y(20)
}

function glyphStrokeRows(units: DutyLogUnits): readonly StrokeRow[] {
  const rows: StrokeRow[] = []
  for (const event of dutyEvents) {
    const glyph = eventGlyphs[event.kind]
    const center = glyphCenter(event, units)
    glyph.paths.forEach((path, pathIndex) => {
      for (let point = 0; point + 1 < path.length; point += 1) {
        const from = path[point]!
        const to = path[point + 1]!
        rows.push({
          id: `glyph-${event.id}-${pathIndex}-${point}`,
          x1: event.at + units.x(from[0]),
          y1: center + units.y(from[1]),
          x2: event.at + units.x(to[0]),
          y2: center + units.y(to[1]),
          stroke: glyph.color,
          strokeWidth: glyph.strokeWidth,
        })
      }
    })
  }
  return rows
}

/** One dot mark per hub because fill and stroke are mark-level options. */
function hubMarks(units: DutyLogUnits) {
  return dutyEvents.flatMap((event) => {
    const { hub } = eventGlyphs[event.kind]
    if (!hub) return []
    const rows: readonly HubRow[] = [
      { id: `hub-${event.id}`, x: event.at, y: glyphCenter(event, units) },
    ]
    return [
      decorative(
        dot(rows, {
          id: `duty-hub-${event.id}`,
          x: 'x',
          y: 'y',
          key: 'id',
          r: hub.r,
          fill: hub.fill,
          stroke: hub.stroke,
          strokeWidth: hub.strokeWidth,
        }),
      ),
    ]
  })
}

function gutterRuleRows(
  units: DutyLogUnits,
  ink: string,
): readonly StrokeRow[] {
  return [
    {
      id: 'gutter-rule',
      x1: dayDurationSeconds + units.x(10),
      y1: laneCount + units.y(7),
      x2: dayDurationSeconds + units.x(88),
      y2: laneCount + units.y(7),
      stroke: ink,
      strokeWidth: 1,
    },
  ]
}

function hourLabelRows(ink: string): readonly LabelRow[] {
  return Array.from({ length: 25 }, (_value, hour) => ({
    id: `hour-label-${hour}`,
    x: hour * 3_600,
    y: 0,
    text: hourLabel(hour),
    fill: ink,
    dx: 0,
    dy: -37,
    anchor: 'middle' as const,
  }))
}

function gutterLabelRows(
  statusColor: (status: DutyStatus) => string,
  ink: string,
): readonly LabelRow[] {
  const totals = dutyStatusTotals()
  const rows: LabelRow[] = []
  for (const status of dutyStatuses) {
    rows.push({
      id: `status-${status}`,
      x: 0,
      y: traceY(status),
      text: status,
      fill: statusColor(status),
      dx: -16,
      dy: 4,
      anchor: 'end',
    })
    rows.push({
      id: `total-${status}`,
      x: dayDurationSeconds,
      y: traceY(status),
      text: formatClock(totals[status]),
      fill: statusColor(status),
      dx: 12,
      dy: 4,
      anchor: 'start',
    })
  }
  rows.push({
    id: 'total-on-duty',
    x: dayDurationSeconds,
    y: laneCount,
    text: formatClock(onDutyTotal()),
    fill: ink,
    dx: 12,
    dy: 24,
    anchor: 'start',
  })
  return rows
}

function segmentLabelRows(ink: string): readonly LabelRow[] {
  return dutySegments.map((segment) => {
    const belowTrace = segment.status === 'ON'
    return {
      id: `label-${segment.id}`,
      x: (segment.start + segment.end) / 2,
      y: belowTrace ? laneCount : traceY(segment.status),
      text: segmentLabel(segment),
      fill: ink,
      dx: 0,
      dy: belowTrace ? -6 : -13,
      anchor: 'middle' as const,
    }
  })
}

function rateLabelRows(): readonly LabelRow[] {
  return dutySegments
    .filter((segment) => segment.rate !== undefined)
    .map((segment) => ({
      id: `rate-${segment.id}`,
      x: segment.start,
      y: traceY(segment.status),
      text: segment.rate!,
      fill: dutyStatusColors.D,
      dx: 18,
      dy: 23,
      anchor: 'start' as const,
    }))
}

const ariaLabel =
  'Driver duty status log for one 24 hour day across off duty, sleeper berth, driving, and on duty not driving lines'

export const catalogCase = tanstackCase(driverDutyLogDefinition, ariaLabel, {
  format: (point) => {
    const { segment } = point.datum as RunRow
    return `${segment.status} · ${formatClock(segment.start)}–${formatClock(segment.end)} · ${segmentLabel(segment)}`
  },
})

export const mount = catalogCase.mount

export const dutyStatuses = ['OFF', 'SB', 'D', 'ON'] as const

export type DutyStatus = (typeof dutyStatuses)[number]

export const dutyStatusColors: Record<DutyStatus, string> = {
  OFF: '#e02020',
  SB: '#111111',
  D: '#1a9c46',
  ON: '#f0a12e',
}

export const gridColor = '#3b46c4'
export const dayDurationSeconds = 86_400

/** One continuous stretch of a single duty status inside the logged day. */
export interface DutySegment {
  id: string
  status: DutyStatus
  start: number
  end: number
  /** Cumulative duty total annotated beside the segment label. */
  cumulative?: string
  /** Miles-per-hour annotation drawn under a driving segment. */
  rate?: string
}

/** Roadside events that print a marker glyph under the grid. */
export type DutyEventKind =
  'power-up' | 'power-down' | 'diagnostic' | 'malfunction'

export interface DutyEvent {
  id: string
  kind: DutyEventKind
  at: number
}

const hours = (value: number) => value * 3_600
const minutes = (value: number) => value * 60

/**
 * A single driver day whose segment durations reproduce the printed status
 * totals exactly and sum to a full 24 hours.
 */
export const dutySegments: readonly DutySegment[] = buildSegments([
  {
    status: 'OFF',
    duration: hours(12) + minutes(11) + 30,
    cumulative: '156h, 11m',
  },
  { status: 'ON', duration: minutes(19) + 11 },
  { status: 'D', duration: hours(1) + minutes(52) + 40, rate: '30m/h' },
  { status: 'ON', duration: hours(1) + minutes(36) + 11 },
  { status: 'D', duration: hours(1) + minutes(12) + 20, rate: '35m/h' },
  { status: 'OFF', duration: minutes(37) + 19 },
  { status: 'D', duration: hours(4) + minutes(28) + 25, rate: '53m/h' },
  {
    status: 'SB',
    duration: hours(1) + minutes(42) + 24,
    cumulative: '10h, 50m',
  },
])

/** Automatic intermediate logs recorded while the vehicle was driving. */
export const intermediateLogTimes: readonly number[] = [
  hours(13) + minutes(23),
  hours(16) + minutes(32),
  hours(18) + minutes(46),
  hours(20) + minutes(12),
  hours(21) + minutes(46),
]

export const dutyEvents: readonly DutyEvent[] = [
  { id: 'power-up', kind: 'power-up', at: hours(8) + minutes(21) },
  { id: 'diagnostic', kind: 'diagnostic', at: dutySegments[1]!.start },
  {
    id: 'malfunction',
    kind: 'malfunction',
    at: dutySegments[1]!.start + minutes(4),
  },
  { id: 'power-down', kind: 'power-down', at: dutySegments[7]!.start },
]

/** Rounded-up per-status totals printed in the right-hand gutter. */
export function dutyStatusTotals(
  segments: readonly DutySegment[] = dutySegments,
): Record<DutyStatus, number> {
  const totals: Record<DutyStatus, number> = { OFF: 0, SB: 0, D: 0, ON: 0 }
  for (const segment of segments) {
    totals[segment.status] += segment.end - segment.start
  }
  return totals
}

/** On-duty total printed under the gutter rule: driving plus on-duty-not-driving. */
export function onDutyTotal(
  segments: readonly DutySegment[] = dutySegments,
): number {
  const totals = dutyStatusTotals(segments)
  return totals.D + totals.ON
}

export function formatClock(seconds: number): string {
  const whole = Math.round(seconds)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${pad(Math.floor(whole / 3_600))}:${pad(Math.floor(whole / 60) % 60)}:${pad(whole % 60)}`
}

/** Segment labels drop seconds the way a printed log sheet does. */
export function formatDuration(seconds: number): string {
  const totalMinutes = Math.floor(seconds / 60)
  const hourPart = Math.floor(totalMinutes / 60)
  const minutePart = totalMinutes % 60
  return hourPart === 0 ? `${minutePart}m` : `${hourPart}h, ${minutePart}m`
}

export function segmentLabel(segment: DutySegment): string {
  const duration = formatDuration(segment.end - segment.start)
  return segment.cumulative ? `${duration}(${segment.cumulative})` : duration
}

/** Midnight, hours 1-11, noon, hours 1-11, midnight. */
export function hourLabel(hour: number): string {
  if (hour === 0 || hour === 24) return 'M'
  if (hour === 12) return 'N'
  return String(hour % 12)
}

function buildSegments(
  entries: readonly (Omit<DutySegment, 'id' | 'start' | 'end'> & {
    duration: number
  })[],
): readonly DutySegment[] {
  let start = 0
  return entries.map((entry, index) => {
    const end = start + entry.duration
    const segment: DutySegment = {
      id: `${entry.status}-${index}`,
      status: entry.status,
      start,
      end,
      ...(entry.cumulative ? { cumulative: entry.cumulative } : {}),
      ...(entry.rate ? { rate: entry.rate } : {}),
    }
    start = end
    return segment
  })
}

import { describe, expect, it } from 'vitest'
import {
  dayDurationSeconds,
  dutyEvents,
  dutySegments,
  dutyStatusTotals,
  formatClock,
  formatDuration,
  hourLabel,
  intermediateLogTimes,
  onDutyTotal,
  segmentLabel,
} from './model'

describe('driver duty log model', () => {
  it('covers the full day with contiguous segments', () => {
    expect(dutySegments[0]!.start).toBe(0)
    expect(dutySegments.at(-1)!.end).toBe(dayDurationSeconds)
    for (const [index, segment] of dutySegments.slice(1).entries()) {
      expect(segment.start).toBe(dutySegments[index]!.end)
      expect(segment.end).toBeGreaterThan(segment.start)
    }
  })

  it('prints the recorded status totals', () => {
    const totals = dutyStatusTotals()
    expect({
      OFF: formatClock(totals.OFF),
      SB: formatClock(totals.SB),
      D: formatClock(totals.D),
      ON: formatClock(totals.ON),
    }).toEqual({
      OFF: '12:48:49',
      SB: '01:42:24',
      D: '07:33:25',
      ON: '01:55:22',
    })
    expect(totals.OFF + totals.SB + totals.D + totals.ON).toBe(
      dayDurationSeconds,
    )
    expect(formatClock(onDutyTotal())).toBe('09:28:47')
  })

  it('drops seconds from segment labels the way a log sheet does', () => {
    expect(formatDuration(59)).toBe('0m')
    expect(formatDuration(3_599)).toBe('59m')
    expect(formatDuration(3_600)).toBe('1h, 0m')
    expect(dutySegments.map(segmentLabel)).toEqual([
      '12h, 11m(156h, 11m)',
      '19m',
      '1h, 52m',
      '1h, 36m',
      '1h, 12m',
      '37m',
      '4h, 28m',
      '1h, 42m(10h, 50m)',
    ])
  })

  it('labels midnight, noon, and the twelve-hour halves', () => {
    expect([0, 1, 11, 12, 13, 23, 24].map(hourLabel)).toEqual([
      'M',
      '1',
      '11',
      'N',
      '1',
      '11',
      'M',
    ])
  })

  it('keeps every event and intermediate log inside the logged day', () => {
    for (const event of dutyEvents) {
      expect(event.at).toBeGreaterThanOrEqual(0)
      expect(event.at).toBeLessThanOrEqual(dayDurationSeconds)
    }
    for (const at of intermediateLogTimes) {
      const driving = dutySegments.find(
        (segment) => segment.start <= at && at <= segment.end,
      )
      expect(driving?.status).toBe('D')
    }
  })
})

export const weightRanges = ['D', 'W', 'M', '6M', 'Y'] as const

export type WeightRange = (typeof weightRanges)[number]

export interface WeightTick {
  readonly index: number
  readonly label: string
  readonly position?: number
}

export interface WeightPage {
  readonly id: string
  readonly average: string
  readonly range: string
  readonly values: readonly number[]
  readonly ticks: readonly WeightTick[]
  readonly pointPositions?: readonly number[]
  readonly markerStart?: number
  readonly markerEnd?: number
  readonly emphasisPosition?: number
  readonly solidGuidePositions?: readonly number[]
}

const monthTicks = (
  labels: readonly string[],
  positions?: readonly number[],
): readonly WeightTick[] =>
  labels.map((label, index) => ({
    index: index * 7 + 5,
    label,
    position: positions?.[index],
  }))

const weekTicks = (
  labels: readonly string[],
  positions?: readonly number[],
): readonly WeightTick[] =>
  labels.map((label, index) => ({ index, label, position: positions?.[index] }))

const dayTicks = (
  labels: readonly string[],
  positions?: readonly number[],
): readonly WeightTick[] =>
  labels.map((label, index) => ({
    index,
    label,
    position: positions?.[index],
  }))

const dayPage = (
  date: string,
  range: string,
  average: string,
  values: readonly number[],
): WeightPage => ({
  id: `day-${date}`,
  average,
  range,
  values,
  ticks: dayTicks(['6 AM', '12 PM', '6 PM'], [0.25, 0.5, 0.75]),
})

export const weightPages: Readonly<Record<WeightRange, readonly WeightPage[]>> =
  {
    D: [
      dayPage(
        '2026-08-04',
        '4 Aug 2026',
        '80.85',
        [80.8, 80.7, 80.9, 80.8, 80.9, 80.8, 80.9, 80.8],
      ),
      dayPage(
        '2026-08-03',
        '3 Aug 2026',
        '80.71',
        [80.7, 80.8, 80.7, 80.6, 80.7, 80.8, 80.7, 80.6],
      ),
      dayPage(
        '2026-08-02',
        '2 Aug 2026',
        '80.83',
        [80.9, 80.8, 80.8, 80.9, 80.7, 80.8, 80.9, 80.8],
      ),
      dayPage(
        '2026-08-01',
        '1 Aug 2026',
        '80.83',
        [81.0, 80.9, 80.8, 80.7, 80.8, 80.9, 80.8, 80.7],
      ),
    ],
    W: [
      {
        id: 'week-2026-07-26',
        average: '80.85',
        range: '26 Jul–1 Aug 2026',
        values: [80.9, 80.64, 80.5, 80.9, 80.3, 81.84, 81.0, 80.9],
        pointPositions: [0, 0.07, 0.214, 0.358, 0.5, 0.787, 0.93, 1],
        markerEnd: 6,
        emphasisPosition: 1 / 7,
        solidGuidePositions: [0],
        ticks: weekTicks(
          ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', ''],
          [0, 1 / 7, 2 / 7, 3 / 7, 4 / 7, 5 / 7, 6 / 7, 1.002],
        ),
      },
      {
        id: 'week-2026-07-26-08-02',
        average: '80.85',
        range: '26 Jul–2 Aug 2026',
        values: [80.9, 80.9, 80.7, 80.3, 80.4, 81.8, 81.0, 80.7, 80.9],
        pointPositions: [0, 0.07, 0.21, 0.36, 0.5, 0.64, 0.79, 0.93, 1],
        markerEnd: 7,
        solidGuidePositions: [0, 1],
        ticks: weekTicks(
          ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', ''],
          [0, 0.145, 0.288, 0.432, 0.575, 0.719, 0.862, 1.002],
        ),
      },
      {
        id: 'week-2026-07-28',
        average: '80.95',
        range: '28 Jul–4 Aug 2026',
        values: [80.6, 80.5, 80.9, 80.3, 81.8, 81.0, 80.7],
        pointPositions: [0, 0.068, 0.21, 0.352, 0.636, 0.777, 0.919],
        markerStart: 1,
        markerEnd: 6,
        solidGuidePositions: [0, 1],
        ticks: weekTicks(
          ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
          [0, 1 / 7, 2 / 7, 3 / 7, 4 / 7, 5 / 7, 6 / 7],
        ),
      },
      {
        id: 'week-2026-07-13',
        average: '81.92',
        range: '13–20 Jul 2026',
        values: [83.1, 81.2, 82.14, 82.44, 81.96, 82.2],
        pointPositions: [0, 0.215, 0.5, 0.644, 0.786, 1],
        markerEnd: 4,
        solidGuidePositions: [0, 1],
        ticks: weekTicks(
          ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
          [-0.001, 0.137, 0.28, 0.424, 0.566, 0.71, 0.853],
        ),
      },
    ],
    M: [
      {
        id: 'month-2026-07-02',
        average: '82.09',
        range: '2 Jul–1 Aug 2026',
        values: [
          83.6, 83.06, 84.26, 84.04, 83.76, 83.6, 83.78, 81.2, 82.14, 82.44,
          81.94, 82.3, 82.1, 80.84, 80.76, 81.14, 80.64, 80.5, 80.9, 80.34,
          81.8, 81.0, 80.9,
        ],
        pointPositions: [
          0, 0.146, 0.209, 0.241, 0.276, 0.308, 0.338, 0.405, 0.47, 0.5, 0.534,
          0.599, 0.631, 0.662, 0.728, 0.761, 0.791, 0.825, 0.858, 0.89, 0.953,
          0.987, 1,
        ],
        markerStart: 1,
        markerEnd: 21,
        emphasisPosition: 0.969,
        solidGuidePositions: [0],
        ticks: monthTicks(
          ['6', '13', '20', '27'],
          [0.129, 0.355, 0.581, 0.807],
        ),
      },
      {
        id: 'month-2026-06-30',
        average: '82.21',
        range: '30 Jun–31 Jul 2026',
        values: [
          84.4, 84.2, 84.46, 84.2, 84.3, 84.74, 84.42, 84.1, 83.7, 83.2, 83.6,
          83.76, 83.06, 82.86, 83.66,
        ],
        pointPositions: [
          0, 0.134, 0.165, 0.199, 0.231, 0.264, 0.296, 0.587, 0.685, 0.748,
          0.813, 0.845, 0.878, 0.91, 0.977,
        ],
        markerStart: 1,
        markerEnd: 14,
        emphasisPosition: 0.96,
        solidGuidePositions: [0],
        ticks: monthTicks(
          ['1', '8', '15', '22', '29'],
          [0, 0.214, 0.441, 0.667, 0.894],
        ),
      },
      {
        id: 'month-2026-05-02',
        average: '84.89',
        range: '2 May–2 Jun 2026',
        values: [
          84.6, 84.6, 85.46, 85.19, 84.64, 84.77, 85.24, 85.42, 84.83, 85.3,
          84.63, 84.57, 84.97, 85.01, 84.71, 84.63, 84.75, 85.03, 84.54,
        ],
        pointPositions: [
          0, 0.014, 0.078, 0.111, 0.174, 0.238, 0.271, 0.303, 0.366, 0.399,
          0.463, 0.494, 0.527, 0.559, 0.623, 0.687, 0.719, 0.751, 1,
        ],
        markerStart: 1,
        markerEnd: 17,
        emphasisPosition: 0.969,
        solidGuidePositions: [0],
        ticks: monthTicks(
          ['4', '11', '18', '25', '1'],
          [0.062, 0.288, 0.515, 0.741, 0.969],
        ),
      },
      {
        id: 'month-2026-06',
        average: '83.92',
        range: 'Jun 2026',
        values: [
          84.48, 84.17, 84.48, 84.2, 84.29, 84.73, 84.44, 84.1, 83.73, 83.21,
          83.63, 83.7, 83.13, 82.87, 83.69,
        ],
        pointPositions: [
          0, 0.148, 0.18, 0.212, 0.244, 0.278, 0.309, 0.6, 0.698, 0.762, 0.826,
          0.859, 0.891, 0.923, 0.987,
        ],
        markerStart: 1,
        markerEnd: 14,
        emphasisPosition: 0.969,
        solidGuidePositions: [0],
        ticks: monthTicks(
          ['1', '8', '15', '22', '29'],
          [0, 0.228, 0.455, 0.682, 0.907],
        ),
      },
      {
        id: 'month-2026-07',
        average: '82.21',
        range: 'Jul 2026',
        values: [
          83.4, 83.66, 83.06, 84.26, 84.04, 83.76, 83.6, 83.78, 81.2, 82.14,
          82.44, 81.94, 82.3, 82.1, 80.84, 80.76, 81.14, 80.64, 80.5, 80.9,
          80.3, 81.8,
        ],
        pointPositions: [
          0, 0.015, 0.177, 0.241, 0.274, 0.308, 0.338, 0.371, 0.435, 0.5, 0.532,
          0.565, 0.631, 0.662, 0.696, 0.761, 0.791, 0.825, 0.856, 0.888, 0.922,
          0.985,
        ],
        markerStart: 1,
        markerEnd: 21,
        emphasisPosition: 0,
        solidGuidePositions: [1.002],
        ticks: monthTicks(
          ['6', '13', '20', '27'],
          [0.161, 0.387, 0.613, 0.839],
        ),
      },
    ],
    '6M': [
      {
        id: 'six-months-2026',
        average: '82.73',
        range: '5 Feb–4 Aug 2026',
        values: [84.9, 84.3, 84.8, 83.9, 83.2, 82.1, 80.9],
        ticks: dayTicks(['Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug']),
      },
    ],
    Y: [
      {
        id: 'year-2026',
        average: '83.44',
        range: '5 Aug 2025–4 Aug 2026',
        values: [
          84.7, 84.9, 84.4, 84.8, 85.0, 84.6, 84.9, 84.2, 83.9, 83.2, 82.1,
          80.9,
        ],
        ticks: dayTicks([
          'Aug',
          'Sep',
          'Oct',
          'Nov',
          'Dec',
          'Jan',
          'Feb',
          'Mar',
          'Apr',
          'May',
          'Jun',
          'Jul',
        ]),
      },
    ],
  }

export function pagesForRange(range: WeightRange) {
  return weightPages[range]
}

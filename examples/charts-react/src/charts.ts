import { cars } from '@charts-poc/demo-data/cars'
import { downloads } from '@charts-poc/demo-data/downloads'
import { industries } from '@charts-poc/demo-data/industries'
import { penguins } from '@charts-poc/demo-data/penguins'
import {
  areaY,
  barX,
  barY,
  colorGradientLegend,
  colorLegend,
  d3Curve,
  dot,
  defineChart,
  group as groupBars,
  lineY,
  rect,
  ruleX,
  ruleY,
} from '@tanstack/charts'
import { bin, group, min } from 'd3-array'
import {
  scaleBand,
  scaleLinear,
  scaleLog,
  scaleOrdinal,
  scaleSqrt,
  scaleUtc,
} from 'd3-scale'
import {
  curveMonotoneX,
  stack,
  stackOffsetExpand,
  stackOffsetWiggle,
  stackOrderInsideOut,
} from 'd3-shape'
import type { CarsRow } from '@charts-poc/demo-data/cars'
import type { DownloadsRow } from '@charts-poc/demo-data/downloads'
import type { IndustriesRow } from '@charts-poc/demo-data/industries'
import type { Bin } from 'd3-array'

export type IndustryHistoryMode = 'line' | 'stacked' | 'share' | 'stream'
export type BarOrientation = 'vertical' | 'horizontal'
export type HorsepowerBin = Bin<CarsRow, number>
export type { DownloadsRow, IndustriesRow }

export type FinanceWaterfallKind = 'revenue' | 'expense' | 'total'

export interface FinanceWaterfallPoint {
  readonly id: string
  readonly label: string
  readonly amount: number
  readonly start: number
  readonly end: number
  readonly kind: FinanceWaterfallKind
}

interface FinanceChange {
  readonly id: string
  readonly label: string
  readonly amount: number
  readonly kind: Exclude<FinanceWaterfallKind, 'total'>
}

export interface FinanceSlide {
  readonly id: string
  readonly period: string
  readonly title: string
  readonly summary: string
  readonly changes: readonly FinanceChange[]
  readonly showTotal: boolean
}

export const financeSlides: readonly FinanceSlide[] = [
  {
    id: 'revenue',
    period: '1 · Revenue',
    title: 'Start with the top line',
    summary: 'Every waterfall starts with the money coming into the business.',
    changes: [
      { id: 'revenue', label: 'Revenue', amount: 620, kind: 'revenue' },
    ],
    showTotal: false,
  },
  {
    id: 'cogs',
    period: '2 · Cost of goods sold',
    title: 'Add the cost of delivering the sale',
    summary:
      'COGS is the first deduction: the direct cost required to turn revenue into a product or service.',
    changes: [
      { id: 'revenue', label: 'Revenue', amount: 620, kind: 'revenue' },
      { id: 'cogs', label: 'COGS', amount: -244, kind: 'expense' },
    ],
    showTotal: false,
  },
  {
    id: 'payroll',
    period: '3 · Payroll',
    title: 'Layer in the people who run the business',
    summary:
      'Payroll joins the bridge as the team turns the product into an operating business.',
    changes: [
      { id: 'revenue', label: 'Revenue', amount: 620, kind: 'revenue' },
      { id: 'cogs', label: 'COGS', amount: -244, kind: 'expense' },
      { id: 'payroll', label: 'Payroll', amount: -148, kind: 'expense' },
    ],
    showTotal: false,
  },
  {
    id: 'marketing',
    period: '4 · Marketing',
    title: 'Invest in the next customer',
    summary:
      'Marketing is a deliberate growth expense, shown as its own step instead of disappearing into a total.',
    changes: [
      { id: 'revenue', label: 'Revenue', amount: 620, kind: 'revenue' },
      { id: 'cogs', label: 'COGS', amount: -244, kind: 'expense' },
      { id: 'payroll', label: 'Payroll', amount: -148, kind: 'expense' },
      { id: 'marketing', label: 'Marketing', amount: -54, kind: 'expense' },
    ],
    showTotal: false,
  },
  {
    id: 'operations',
    period: '5 · Operations',
    title: 'Keep the machine running',
    summary:
      'Operations covers the systems, tools, and overhead that keep the company moving.',
    changes: [
      { id: 'revenue', label: 'Revenue', amount: 620, kind: 'revenue' },
      { id: 'cogs', label: 'COGS', amount: -244, kind: 'expense' },
      { id: 'payroll', label: 'Payroll', amount: -148, kind: 'expense' },
      { id: 'marketing', label: 'Marketing', amount: -54, kind: 'expense' },
      { id: 'operations', label: 'Ops', amount: -42, kind: 'expense' },
    ],
    showTotal: false,
  },
  {
    id: 'taxes',
    period: '6 · Taxes',
    title: 'Account for the final obligation',
    summary:
      'Taxes are the last expense in this bridge before we reveal the result.',
    changes: [
      { id: 'revenue', label: 'Revenue', amount: 620, kind: 'revenue' },
      { id: 'cogs', label: 'COGS', amount: -244, kind: 'expense' },
      { id: 'payroll', label: 'Payroll', amount: -148, kind: 'expense' },
      { id: 'marketing', label: 'Marketing', amount: -54, kind: 'expense' },
      { id: 'operations', label: 'Ops', amount: -42, kind: 'expense' },
      { id: 'taxes', label: 'Taxes', amount: -29, kind: 'expense' },
    ],
    showTotal: false,
  },
  {
    id: 'net-profit',
    period: '7 · Net profit',
    title: 'Reveal what remains',
    summary:
      'The final bar makes the running total explicit: revenue minus every expense in the story.',
    changes: [
      { id: 'revenue', label: 'Revenue', amount: 620, kind: 'revenue' },
      { id: 'cogs', label: 'COGS', amount: -244, kind: 'expense' },
      { id: 'payroll', label: 'Payroll', amount: -148, kind: 'expense' },
      { id: 'marketing', label: 'Marketing', amount: -54, kind: 'expense' },
      { id: 'operations', label: 'Ops', amount: -42, kind: 'expense' },
      { id: 'taxes', label: 'Taxes', amount: -29, kind: 'expense' },
    ],
    showTotal: true,
  },
]

export const financeSlideCount = financeSlides.length

export interface NpmDownloadsRow {
  readonly id: string
  readonly library: string
  readonly packageName: string
  readonly downloads: number
  readonly color: string
}

export interface NpmDownloadsWeek {
  readonly id: string
  readonly date: Date
  readonly rows: readonly NpmDownloadsRow[]
}

const npmLibraryCatalog = [
  {
    id: 'tanstack-charts',
    library: 'TanStack Charts',
    packageName: '@tanstack/charts',
    color: '#6366f1',
  },
  {
    id: 'chartjs',
    library: 'Chart.js',
    packageName: 'chart.js',
    color: '#f43f5e',
  },
  {
    id: 'apache-echarts',
    library: 'Apache ECharts',
    packageName: 'echarts',
    color: '#0ea5e9',
  },
  {
    id: 'recharts',
    library: 'Recharts',
    packageName: 'recharts',
    color: '#10b981',
  },
  {
    id: 'observable-plot',
    library: 'Observable Plot',
    packageName: '@observablehq/plot',
    color: '#f59e0b',
  },
] as const

// A deterministic five-year stand-in for weekly npm snapshots. The values are
// intentionally illustrative so the example can ship without a runtime
// dependency on npm's API while still producing frequent rank changes.
const npmDownloadHistoryWeeks = 260
const npmDownloadStart = Date.UTC(2021, 0, 3)
const npmDownloadDates = Array.from(
  { length: npmDownloadHistoryWeeks },
  (_, weekIndex) =>
    new Date(npmDownloadStart + weekIndex * 7 * 24 * 60 * 60 * 1000),
)

interface NpmDownloadRegime {
  readonly libraryIndex: number
  readonly startWeek: number
  readonly endWeek: number
  readonly multiplier: number
}

// These broad regimes create the visual beats of a racing-bar video: one
// package dominates for a while, another surges, and occasional dropouts make
// the ranking meaningfully reorder instead of drifting monotonically.
const npmDownloadRegimes: readonly NpmDownloadRegime[] = [
  { libraryIndex: 1, startWeek: 0, endWeek: 52, multiplier: 1.3 },
  { libraryIndex: 0, startWeek: 42, endWeek: 92, multiplier: 2.0 },
  { libraryIndex: 2, startWeek: 84, endWeek: 136, multiplier: 1.8 },
  { libraryIndex: 4, startWeek: 104, endWeek: 138, multiplier: 0.14 },
  { libraryIndex: 3, startWeek: 144, endWeek: 194, multiplier: 1.85 },
  { libraryIndex: 1, startWeek: 202, endWeek: 234, multiplier: 0.18 },
  { libraryIndex: 0, startWeek: 198, endWeek: 252, multiplier: 1.7 },
]

export const npmDownloadWeeks = npmDownloadDates.map(
  (date, weekIndex): NpmDownloadsWeek => ({
    id: date.toISOString().slice(0, 10),
    date,
    rows: npmLibraryCatalog.map((library, libraryIndex) => ({
      ...library,
      downloads: createIllustrativeNpmDownloads(libraryIndex, weekIndex),
    })),
  }),
)

export const npmDownloadWeekCount = npmDownloadWeeks.length

const npmDownloadAxisMax =
  (Math.ceil(
    Math.max(
      ...npmDownloadWeeks.flatMap((week) =>
        week.rows.map((row) => row.downloads),
      ),
    ) / 1_000_000,
  ) +
    1) *
  1_000_000

function createIllustrativeNpmDownloads(
  libraryIndex: number,
  weekIndex: number,
) {
  const progress = weekIndex / (npmDownloadHistoryWeeks - 1)
  const seasonal = Math.sin((weekIndex * Math.PI * 2) / 13)
  const annual = Math.sin((weekIndex * Math.PI * 2) / 52)
  const noise = Math.sin(weekIndex * 1.73 + libraryIndex * 2.1)
  const phase = libraryIndex * 0.9

  const millions = [
    1.05 + 3.2 * progress + 0.55 * Math.sin(weekIndex / 23 + phase),
    4.35 - 0.55 * progress + 0.4 * Math.sin(weekIndex / 17 + phase),
    3.7 + 0.25 * progress + 0.45 * Math.sin(weekIndex / 20 + phase),
    2.8 + 0.7 * progress + 0.5 * Math.sin(weekIndex / 19 + phase),
    0.8 + 0.6 * progress + 0.18 * Math.sin(weekIndex / 16 + phase),
  ][libraryIndex]!

  const adjustedMillions =
    (millions + seasonal * 0.12 + annual * 0.16 + noise * 0.07) *
    npmDownloadRegimes.reduce(
      (multiplier, regime) =>
        regime.libraryIndex === libraryIndex
          ? multiplier *
            (1 +
              (regime.multiplier - 1) *
                regimePulse(weekIndex, regime.startWeek, regime.endWeek))
          : multiplier,
      1,
    )

  return Math.max(100_000, Math.round(adjustedMillions * 100) * 10_000)
}

function regimePulse(weekIndex: number, startWeek: number, endWeek: number) {
  const fadeWeeks = 8
  const rise = smoothStep((weekIndex - startWeek) / fadeWeeks)
  const fall = smoothStep((endWeek - weekIndex) / fadeWeeks)
  return Math.min(rise, fall)
}

function smoothStep(value: number) {
  const clamped = Math.max(0, Math.min(1, value))
  return clamped * clamped * (3 - 2 * clamped)
}

export function createNpmDownloadsChart(week: NpmDownloadsWeek) {
  const ranked = [...week.rows].sort(
    (left, right) => right.downloads - left.downloads,
  )

  return defineChart(({ width }) => ({
    marks: [
      ruleX([0], { strokeOpacity: 0.22 }),
      barX(ranked, {
        id: 'npm downloads ranking',
        x: 'downloads',
        y: 'library',
        key: 'id',
        motion: ({ phase, datumIndex }) => ({
          delay: phase === 'enter' ? datumIndex * 24 : 0,
          transition: {
            type: 'spring',
            stiffness: phase === 'update' ? 110 : 150,
            damping: 25,
            mass: 1.1,
          },
        }),
        color: 'library',
        radius: 6,
        inset: width < 520 ? 2 : 3,
      }),
    ],
    x: {
      scale: scaleLinear<number>().domain([0, npmDownloadAxisMax]),
      grid: true,
      axis: {
        motion: {
          transition: { type: 'tween', duration: 180 },
        },
        ticks: {
          count: width < 520 ? 4 : 6,
          format: formatNpmDownloads,
          motion: {
            transition: { type: 'tween', duration: 160 },
          },
        },
        tickLabels: {
          motion: {
            transition: { type: 'tween', duration: 120 },
          },
        },
        label: width < 520 ? undefined : 'Weekly npm downloads',
      },
    },
    y: {
      scale: () =>
        scaleBand<string>()
          .domain(ranked.map((row) => row.library))
          .paddingInner(0.2)
          .paddingOuter(0.1),
    },
    color: {
      domain: npmLibraryCatalog.map((library) => library.library),
      range: npmLibraryCatalog.map((library) => library.color),
    },
  }))
}

export type GapminderRegion = 'Africa' | 'Americas' | 'Asia' | 'Europe'

export interface GapminderRow {
  readonly country: string
  readonly region: GapminderRegion
  readonly gdpPerCapita: number
  readonly lifeExpectancy: number
  readonly population: number
}

export interface GapminderYearFrame {
  readonly year: number
  readonly rows: readonly GapminderRow[]
}

interface GapminderCountrySeed extends GapminderRow {
  readonly startGdpPerCapita: number
  readonly endGdpPerCapita: number
  readonly startLifeExpectancy: number
  readonly endLifeExpectancy: number
  readonly startPopulation: number
  readonly endPopulation: number
  readonly growthShape: number
}

const gapminderCountrySeeds: readonly GapminderCountrySeed[] = [
  // These trajectories are intentionally illustrative. They preserve the
  // shape and density of the Gapminder story without shipping a runtime data
  // dependency or pretending that this compact demo fixture is a census.
  {
    country: 'Nigeria',
    region: 'Africa',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 600,
    endGdpPerCapita: 5500,
    startLifeExpectancy: 28,
    endLifeExpectancy: 55,
    startPopulation: 16_000_000,
    endPopulation: 230_000_000,
    growthShape: 1.12,
  },
  {
    country: 'Ethiopia',
    region: 'Africa',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 450,
    endGdpPerCapita: 2500,
    startLifeExpectancy: 27,
    endLifeExpectancy: 67,
    startPopulation: 8_000_000,
    endPopulation: 130_000_000,
    growthShape: 1.3,
  },
  {
    country: 'South Africa',
    region: 'Africa',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 1100,
    endGdpPerCapita: 13_000,
    startLifeExpectancy: 38,
    endLifeExpectancy: 65,
    startPopulation: 6_000_000,
    endPopulation: 63_000_000,
    growthShape: 0.95,
  },
  {
    country: 'Kenya',
    region: 'Africa',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 500,
    endGdpPerCapita: 5000,
    startLifeExpectancy: 29,
    endLifeExpectancy: 62,
    startPopulation: 3_000_000,
    endPopulation: 55_000_000,
    growthShape: 1.18,
  },
  {
    country: 'Ghana',
    region: 'Africa',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 550,
    endGdpPerCapita: 6500,
    startLifeExpectancy: 29,
    endLifeExpectancy: 64,
    startPopulation: 3_000_000,
    endPopulation: 34_000_000,
    growthShape: 1.08,
  },
  {
    country: 'Egypt',
    region: 'Africa',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 900,
    endGdpPerCapita: 12_500,
    startLifeExpectancy: 35,
    endLifeExpectancy: 72,
    startPopulation: 10_000_000,
    endPopulation: 115_000_000,
    growthShape: 1.02,
  },
  {
    country: 'Tanzania',
    region: 'Africa',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 400,
    endGdpPerCapita: 2800,
    startLifeExpectancy: 28,
    endLifeExpectancy: 66,
    startPopulation: 3_000_000,
    endPopulation: 70_000_000,
    growthShape: 1.25,
  },
  {
    country: 'Democratic Republic of the Congo',
    region: 'Africa',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 450,
    endGdpPerCapita: 2100,
    startLifeExpectancy: 30,
    endLifeExpectancy: 60,
    startPopulation: 2_000_000,
    endPopulation: 110_000_000,
    growthShape: 1.3,
  },
  {
    country: 'China',
    region: 'Asia',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 700,
    endGdpPerCapita: 12_500,
    startLifeExpectancy: 36,
    endLifeExpectancy: 78,
    startPopulation: 400_000_000,
    endPopulation: 1_410_000_000,
    growthShape: 1.08,
  },
  {
    country: 'India',
    region: 'Asia',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 650,
    endGdpPerCapita: 7500,
    startLifeExpectancy: 32,
    endLifeExpectancy: 68,
    startPopulation: 240_000_000,
    endPopulation: 1_420_000_000,
    growthShape: 1.15,
  },
  {
    country: 'Japan',
    region: 'Asia',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 1800,
    endGdpPerCapita: 43_000,
    startLifeExpectancy: 45,
    endLifeExpectancy: 85,
    startPopulation: 44_000_000,
    endPopulation: 124_000_000,
    growthShape: 0.92,
  },
  {
    country: 'Indonesia',
    region: 'Asia',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 700,
    endGdpPerCapita: 12_500,
    startLifeExpectancy: 35,
    endLifeExpectancy: 71,
    startPopulation: 40_000_000,
    endPopulation: 280_000_000,
    growthShape: 1.14,
  },
  {
    country: 'Bangladesh',
    region: 'Asia',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 500,
    endGdpPerCapita: 2700,
    startLifeExpectancy: 33,
    endLifeExpectancy: 73,
    startPopulation: 30_000_000,
    endPopulation: 173_000_000,
    growthShape: 1.25,
  },
  {
    country: 'Pakistan',
    region: 'Asia',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 600,
    endGdpPerCapita: 5400,
    startLifeExpectancy: 34,
    endLifeExpectancy: 67,
    startPopulation: 17_000_000,
    endPopulation: 240_000_000,
    growthShape: 1.16,
  },
  {
    country: 'South Korea',
    region: 'Asia',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 900,
    endGdpPerCapita: 33_000,
    startLifeExpectancy: 40,
    endLifeExpectancy: 84,
    startPopulation: 13_000_000,
    endPopulation: 52_000_000,
    growthShape: 0.86,
  },
  {
    country: 'Vietnam',
    region: 'Asia',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 500,
    endGdpPerCapita: 4400,
    startLifeExpectancy: 36,
    endLifeExpectancy: 74,
    startPopulation: 16_000_000,
    endPopulation: 100_000_000,
    growthShape: 1.16,
  },
  {
    country: 'United Kingdom',
    region: 'Europe',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 4000,
    endGdpPerCapita: 46_000,
    startLifeExpectancy: 50,
    endLifeExpectancy: 82,
    startPopulation: 38_000_000,
    endPopulation: 69_000_000,
    growthShape: 0.9,
  },
  {
    country: 'Germany',
    region: 'Europe',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 4300,
    endGdpPerCapita: 53_000,
    startLifeExpectancy: 45,
    endLifeExpectancy: 81,
    startPopulation: 56_000_000,
    endPopulation: 84_000_000,
    growthShape: 0.91,
  },
  {
    country: 'France',
    region: 'Europe',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 4500,
    endGdpPerCapita: 48_000,
    startLifeExpectancy: 48,
    endLifeExpectancy: 83,
    startPopulation: 40_000_000,
    endPopulation: 68_000_000,
    growthShape: 0.94,
  },
  {
    country: 'Italy',
    region: 'Europe',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 3800,
    endGdpPerCapita: 44_000,
    startLifeExpectancy: 44,
    endLifeExpectancy: 83,
    startPopulation: 34_000_000,
    endPopulation: 59_000_000,
    growthShape: 0.96,
  },
  {
    country: 'Spain',
    region: 'Europe',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 3200,
    endGdpPerCapita: 43_000,
    startLifeExpectancy: 37,
    endLifeExpectancy: 84,
    startPopulation: 20_000_000,
    endPopulation: 48_000_000,
    growthShape: 1.0,
  },
  {
    country: 'Sweden',
    region: 'Europe',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 5200,
    endGdpPerCapita: 57_000,
    startLifeExpectancy: 55,
    endLifeExpectancy: 83,
    startPopulation: 5_000_000,
    endPopulation: 10_500_000,
    growthShape: 0.88,
  },
  {
    country: 'Poland',
    region: 'Europe',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 2300,
    endGdpPerCapita: 35_000,
    startLifeExpectancy: 45,
    endLifeExpectancy: 78,
    startPopulation: 24_000_000,
    endPopulation: 38_000_000,
    growthShape: 1.02,
  },
  {
    country: 'Russia',
    region: 'Europe',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 2500,
    endGdpPerCapita: 30_000,
    startLifeExpectancy: 35,
    endLifeExpectancy: 73,
    startPopulation: 70_000_000,
    endPopulation: 144_000_000,
    growthShape: 1.06,
  },
  {
    country: 'United States',
    region: 'Americas',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 8000,
    endGdpPerCapita: 76_000,
    startLifeExpectancy: 48,
    endLifeExpectancy: 79,
    startPopulation: 76_000_000,
    endPopulation: 342_000_000,
    growthShape: 0.86,
  },
  {
    country: 'Canada',
    region: 'Americas',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 7000,
    endGdpPerCapita: 55_000,
    startLifeExpectancy: 50,
    endLifeExpectancy: 83,
    startPopulation: 5_000_000,
    endPopulation: 40_000_000,
    growthShape: 0.9,
  },
  {
    country: 'Brazil',
    region: 'Americas',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 1800,
    endGdpPerCapita: 11_000,
    startLifeExpectancy: 35,
    endLifeExpectancy: 75,
    startPopulation: 18_000_000,
    endPopulation: 216_000_000,
    growthShape: 1.06,
  },
  {
    country: 'Mexico',
    region: 'Americas',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 2200,
    endGdpPerCapita: 12_500,
    startLifeExpectancy: 37,
    endLifeExpectancy: 75,
    startPopulation: 13_000_000,
    endPopulation: 130_000_000,
    growthShape: 1.02,
  },
  {
    country: 'Argentina',
    region: 'Americas',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 3500,
    endGdpPerCapita: 23_000,
    startLifeExpectancy: 48,
    endLifeExpectancy: 77,
    startPopulation: 5_000_000,
    endPopulation: 46_000_000,
    growthShape: 0.98,
  },
  {
    country: 'Colombia',
    region: 'Americas',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 1400,
    endGdpPerCapita: 7500,
    startLifeExpectancy: 33,
    endLifeExpectancy: 77,
    startPopulation: 4_000_000,
    endPopulation: 52_000_000,
    growthShape: 1.08,
  },
  {
    country: 'Chile',
    region: 'Americas',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 1800,
    endGdpPerCapita: 16_000,
    startLifeExpectancy: 39,
    endLifeExpectancy: 80,
    startPopulation: 3_000_000,
    endPopulation: 20_000_000,
    growthShape: 0.98,
  },
  {
    country: 'Turkey',
    region: 'Asia',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 1300,
    endGdpPerCapita: 15_000,
    startLifeExpectancy: 35,
    endLifeExpectancy: 78,
    startPopulation: 14_000_000,
    endPopulation: 85_000_000,
    growthShape: 1.03,
  },
  {
    country: 'Australia',
    region: 'Asia',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 6500,
    endGdpPerCapita: 60_000,
    startLifeExpectancy: 56,
    endLifeExpectancy: 83,
    startPopulation: 4_000_000,
    endPopulation: 27_000_000,
    growthShape: 0.88,
  },
  {
    country: 'New Zealand',
    region: 'Asia',
    gdpPerCapita: 0,
    lifeExpectancy: 0,
    population: 0,
    startGdpPerCapita: 6000,
    endGdpPerCapita: 48_000,
    startLifeExpectancy: 55,
    endLifeExpectancy: 82,
    startPopulation: 1_000_000,
    endPopulation: 5_300_000,
    growthShape: 0.91,
  },
] as const

const gapminderYears = Array.from({ length: 126 }, (_, index) => 1900 + index)

export const illustrativeGapminderYearFrames: readonly GapminderYearFrame[] =
  gapminderYears.map((year) => {
    const progress = (year - 1900) / (2025 - 1900)
    const rows = gapminderCountrySeeds
      .map((country) => {
        const shapedProgress = Math.pow(progress, country.growthShape)
        const growthPulse =
          1 + Math.sin(progress * Math.PI * 5 + country.country.length) * 0.018
        return {
          country: country.country,
          region: country.region,
          gdpPerCapita: Math.max(
            260,
            country.startGdpPerCapita *
              Math.pow(
                country.endGdpPerCapita / country.startGdpPerCapita,
                shapedProgress,
              ) *
              growthPulse,
          ),
          lifeExpectancy:
            country.startLifeExpectancy +
            (country.endLifeExpectancy - country.startLifeExpectancy) *
              smoothStep(shapedProgress),
          population: Math.max(
            1_000_000,
            country.startPopulation *
              Math.pow(
                country.endPopulation / country.startPopulation,
                shapedProgress,
              ),
          ),
        } satisfies GapminderRow
      })
      .sort((left, right) => left.population - right.population)

    return { year, rows }
  })

export const gapminderRegionColors: Record<GapminderRegion, string> = {
  Africa: '#00d5e9',
  Americas: '#7feb00',
  Asia: '#ff5872',
  Europe: '#ffe700',
}

export const gapminderDataSources = {
  countries:
    'https://raw.githubusercontent.com/open-numbers/ddf--gapminder--fasttrack/master/ddf--entities--geo--country.csv',
  gdpPerCapita:
    'https://raw.githubusercontent.com/open-numbers/ddf--gapminder--fasttrack/master/countries_etc_datapoints/ddf--datapoints--gdp_pcap--by--country--time.csv',
  lifeExpectancy:
    'https://raw.githubusercontent.com/open-numbers/ddf--gapminder--fasttrack/master/countries_etc_datapoints/ddf--datapoints--lex--by--country--time.csv',
  population:
    'https://raw.githubusercontent.com/open-numbers/ddf--gapminder--fasttrack/master/countries_etc_datapoints/ddf--datapoints--pop--by--country--time.csv',
} as const

const gapminderRegionNames: Record<string, GapminderRegion> = {
  africa: 'Africa',
  americas: 'Americas',
  asia: 'Asia',
  europe: 'Europe',
}

interface GapminderCsvRow {
  readonly country?: string
  readonly name?: string
  readonly world_4region?: string
  readonly time?: string
  readonly gdp_pcap?: string
  readonly lex?: string
  readonly pop?: string
}

export async function loadGapminderYearFrames(): Promise<
  readonly GapminderYearFrame[]
> {
  const [countriesText, gdpText, lifeText, populationText] = await Promise.all(
    Object.values(gapminderDataSources).map((source) =>
      fetch(source).then((response) => {
        if (!response.ok) {
          throw new Error(`Gapminder data request failed: ${response.status}`)
        }
        return response.text()
      }),
    ),
  )

  const countries = parseGapminderCsv(countriesText)
  const gdpRows = parseGapminderCsv(gdpText)
  const lifeRows = parseGapminderCsv(lifeText)
  const populationRows = parseGapminderCsv(populationText)
  const gdp = indexGapminderValues(gdpRows, 'gdp_pcap')
  const life = indexGapminderValues(lifeRows, 'lex')
  const population = indexGapminderValues(populationRows, 'pop')
  const countryNames = new Map(
    countries.flatMap((country) =>
      country.country && country.name
        ? [[country.country, country.name] as const]
        : [],
    ),
  )
  const countryRegions = new Map(
    countries.flatMap((country) => {
      const region = country.world_4region
        ? gapminderRegionNames[country.world_4region]
        : undefined
      return country.country && region
        ? [[country.country, region] as const]
        : []
    }),
  )
  const years = Array.from(gdp.values()).reduce<Set<number>>(
    (commonYears, values) => {
      const nextYears = new Set(values.keys())
      return commonYears.size === 0
        ? nextYears
        : new Set([...commonYears].filter((year) => nextYears.has(year)))
    },
    new Set<number>(),
  )

  const frameYears = [...years]
    .filter((year) => year >= 1800 && year <= 2025)
    .sort((left, right) => left - right)
  const validCountries = [...countryRegions.entries()].filter(([country]) =>
    frameYears.some(
      (year) =>
        gdp.get(country)?.has(year) &&
        life.get(country)?.has(year) &&
        population.get(country)?.has(year),
    ),
  )

  return frameYears.map((year) => ({
    year,
    rows: validCountries
      .flatMap(([country, region]) => {
        const gdpPerCapita = gdp.get(country)?.get(year)
        const lifeExpectancy = life.get(country)?.get(year)
        const countryPopulation = population.get(country)?.get(year)
        if (
          gdpPerCapita === undefined ||
          lifeExpectancy === undefined ||
          countryPopulation === undefined
        )
          return []
        return [
          {
            country: countryNames.get(country) ?? country,
            region,
            gdpPerCapita,
            lifeExpectancy,
            population: countryPopulation,
          } satisfies GapminderRow,
        ]
      })
      .sort((left, right) => left.population - right.population),
  }))
}

function parseGapminderCsv(text: string): readonly GapminderCsvRow[] {
  const lines = text.trim().split(/\r?\n/)
  const headers = parseGapminderCsvLine(lines[0] ?? '')
  return lines.slice(1).map((line) => {
    const values = parseGapminderCsvLine(line)
    return headers.reduce<GapminderCsvRow>((row, header, index) => {
      ;(row as Record<string, string>)[header] = values[index] ?? ''
      return row
    }, {})
  })
}

function parseGapminderCsvLine(line: string) {
  const values: string[] = []
  let value = ''
  let quoted = false
  for (const character of line) {
    if (character === '"') {
      quoted = !quoted
    } else if (character === ',' && !quoted) {
      values.push(value)
      value = ''
    } else {
      value += character
    }
  }
  values.push(value)
  return values
}

function indexGapminderValues(
  rows: readonly GapminderCsvRow[],
  valueKey: 'gdp_pcap' | 'lex' | 'pop',
) {
  const values = new Map<string, Map<number, number>>()
  for (const row of rows) {
    const country = row.country
    const year = Number(row.time)
    const value = Number(row[valueKey])
    if (!country || !Number.isFinite(year) || !Number.isFinite(value)) continue
    const countryValues = values.get(country) ?? new Map<number, number>()
    countryValues.set(year, value)
    values.set(country, countryValues)
  }
  return values
}

export function createGapminderChart(frame: GapminderYearFrame) {
  return defineChart(({ width }) => ({
    marks: [
      dot(frame.rows, {
        id: 'gapminder countries',
        x: 'gdpPerCapita',
        y: 'lifeExpectancy',
        r: 'population',
        rScale: {
          scale: () =>
            scaleSqrt<number>()
              .domain([1_000_000, 1_500_000_000])
              .range([4, width < 600 ? 27 : 39]),
        },
        key: 'country',
        color: 'region',
        fillOpacity: 0.78,
        stroke: '#fff',
        strokeOpacity: 0.88,
        strokeWidth: 1.1,
        motion: ({ phase }) => ({
          transition:
            phase === 'enter'
              ? { type: 'spring', stiffness: 180, damping: 28, mass: 0.8 }
              : { type: 'spring', stiffness: 105, damping: 25, mass: 1.2 },
        }),
      }),
    ],
    x: {
      scale: scaleLog<number>().domain([250, 160_000]),
      grid: true,
      axis: {
        ticks: {
          count: width < 600 ? 5 : 8,
          format: formatGapminderIncome,
          motion: { transition: { type: 'tween', duration: 120 } },
        },
        tickLabels: {
          motion: { transition: { type: 'tween', duration: 100 } },
        },
        label: width < 600 ? undefined : 'GDP per capita',
      },
    },
    y: {
      scale: scaleLinear<number>().domain([20, 90]),
      grid: true,
      axis: {
        ticks: {
          count: width < 600 ? 5 : 8,
          format: (value: number) => `${value}`,
          motion: { transition: { type: 'tween', duration: 120 } },
        },
        tickLabels: {
          motion: { transition: { type: 'tween', duration: 100 } },
        },
        label: width < 600 ? undefined : 'Life expectancy',
      },
    },
    color: {
      domain: Object.keys(gapminderRegionColors) as GapminderRegion[],
      range: Object.values(gapminderRegionColors),
    },
  }))
}

export function formatGapminderIncome(value: number) {
  if (value >= 1000) {
    return value >= 10_000
      ? `${Math.round(value / 1000)}k`
      : `${(value / 1000).toFixed(1)}k`
  }
  return `${Math.round(value)}`
}

export function formatGapminderPopulation(value: number) {
  if (value >= 1_000_000_000)
    return `${(value / 1_000_000_000).toFixed(1)}B people`
  return `${Math.round(value / 1_000_000)}M people`
}

function formatNpmDownloads(value: number) {
  if (value === 0) return '0'
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`
  return `${Math.round(value / 1_000)}K`
}

export function createFinanceWaterfallChart(slide: FinanceSlide) {
  const rows = buildFinanceWaterfall(slide.changes, slide.showTotal)

  return defineChart(({ width }) => ({
    marks: [
      barY(rows, {
        id: 'finance waterfall',
        x: 'label',
        y1: 'start',
        y2: 'end',
        key: 'id',
        motion: ({ phase, datumIndex }) => ({
          delay: phase === 'enter' ? datumIndex * 48 : 0,
          transition:
            phase === 'exit'
              ? { type: 'tween', duration: 220, easing: 'ease-in' }
              : {
                  type: 'spring',
                  stiffness: 170,
                  damping: 26,
                  mass: 1,
                },
        }),
        color: 'kind',
        inset: 2,
        radius: 3,
      }),
      ruleY([0], { stroke: '#64748b', strokeOpacity: 0.6 }),
    ],
    x: {
      scale: () => scaleBand<string>().padding(0.14),
      axis: { tickLabels: { rotate: width < 620 ? -42 : -24 } },
    },
    y: {
      scale: scaleLinear,
      nice: 5,
      grid: true,
      axis: { label: 'USD thousands' },
    },
    color: {
      domain: ['revenue', 'expense', 'total'] as const,
      range: ['#10b981', '#f97316', '#6366f1'],
      legend: colorLegend({ label: 'Bridge' }),
    },
  }))
}

function buildFinanceWaterfall(
  changes: readonly FinanceChange[],
  showTotal: boolean,
): readonly FinanceWaterfallPoint[] {
  let total = 0
  const points = changes.map((change): FinanceWaterfallPoint => {
    const start = total
    total += change.amount
    return { ...change, start, end: total }
  })

  return showTotal
    ? [
        ...points,
        {
          id: 'net-profit',
          label: 'Net profit',
          amount: total,
          start: 0,
          end: total,
          kind: 'total',
        },
      ]
    : points
}

export interface IndustryInterval extends IndustriesRow {
  readonly lower: number
  readonly upper: number
}

export interface PenguinCount {
  readonly species: string
  readonly sex: PenguinSex
  readonly penguins: number
  readonly countStart: number
  readonly countEnd: number
}

interface WideIndustryMonth {
  readonly date: Date
  readonly byIndustry: ReadonlyMap<string, IndustriesRow>
}

interface RankedCar extends CarsRow {
  readonly 'economy (mpg)': number
  readonly 'power (hp)': number
}

type PenguinSex = 'FEMALE' | 'MALE'
type RankingMetric = 'economy (mpg)' | 'power (hp)'

const trackedIndustries = [
  'Wholesale and Retail Trade',
  'Manufacturing',
  'Construction',
] as const
const industryColors = ['#ef4444', '#22c55e', '#3b82f6']
const industryWindowStarts = [0, 30, 60, 90]
const industryWindowMonths = 30
const industryDates = Array.from(
  new Map(industries.map((row) => [row.date.getTime(), row.date])).values(),
)

const penguinSexes: readonly PenguinSex[] = ['FEMALE', 'MALE']
const penguinColors = ['#2563eb', '#f97316']
const penguinSpecies = Array.from(new Set(penguins.map((row) => row.species)))

export const industryWindowCount = industryWindowStarts.length

export function industryWindowLabel(windowIndex: number) {
  const rows = selectIndustryWindow(windowIndex)
  const first = rows[0]?.date
  const last = rows.at(-1)?.date
  if (!first || !last) return 'No observations'
  return `${monthYear.format(first)}–${monthYear.format(last)}`
}

export function createIndustryHistoryChart(
  mode: IndustryHistoryMode,
  windowIndex: number,
  zoomed: boolean,
) {
  const observations = selectIndustryWindow(windowIndex)
  const intervals = mode === 'line' ? [] : stackIndustries(observations, mode)
  const dates = Array.from(
    new Map(observations.map((row) => [row.date.getTime(), row.date])).values(),
  )
  const zoomStart = dates.at(-10)
  const zoomEnd = dates.at(-1)

  return defineChart(({ width }) => ({
    marks:
      mode === 'line'
        ? [
            ruleY([0], { strokeOpacity: 0.3 }),
            lineY(observations, {
              id: 'industry unemployment',
              x: 'date',
              y: 'unemployed',
              color: 'industry',
              strokeWidth: 2,
              curve: d3Curve(curveMonotoneX),
            }),
          ]
        : [
            ruleY([0], { strokeOpacity: 0.3 }),
            areaY(intervals, {
              id: `industry unemployment ${mode}`,
              x: 'date',
              y1: 'lower',
              y2: 'upper',
              color: 'industry',
              fillOpacity: 0.82,
              curve: d3Curve(curveMonotoneX),
            }),
          ],
    x: {
      scale:
        zoomed && zoomStart && zoomEnd
          ? scaleUtc().domain([zoomStart, zoomEnd])
          : scaleUtc,
      axis: { ticks: { count: width < 520 ? 4 : 7 }, label: 'Month' },
    },
    y: {
      scale:
        mode === 'share' ? scaleLinear().domain([0, 1]).nice(5) : scaleLinear,
      nice: 5,
      grid: true,
      axis: {
        ticks: {
          count: 5,
          format: mode === 'share' ? formatPercent : formatNumber,
        },
        label:
          mode === 'share'
            ? 'Share of selected industries'
            : 'Unemployed (thousands)',
      },
    },
    color: {
      scale: scaleOrdinal<string, string>()
        .domain([...trackedIndustries])
        .range(industryColors),
      legend: colorLegend({ label: 'Industry', itemWidth: 180 }),
    },
    clip: zoomed,
  }))
}

export function createPenguinChart(
  orientation: BarOrientation,
  stacked: boolean,
) {
  const rows = penguinCounts()
  const vertical = orientation === 'vertical'
  const categoryScale = scaleBand<string>()
    .domain(penguinSpecies)
    .paddingInner(0.14)
    .paddingOuter(0.06)
  const groupScale = scaleBand<string>()
    .domain([...penguinSexes])
    .paddingInner(0.08)

  return defineChart(({ width }) => ({
    marks: vertical
      ? [
          ruleY([0], { strokeOpacity: 0.3 }),
          barY(rows, {
            id: stacked ? 'penguins stacked' : 'penguins grouped',
            x: 'species',
            ...(stacked
              ? { y1: 'countStart', y2: 'countEnd' }
              : { y: 'penguins', layout: groupBars({ scale: groupScale }) }),
            color: 'sex',
            inset: 1,
            radius: stacked ? 0 : 2,
          }),
        ]
      : [
          ruleX([0], { strokeOpacity: 0.3 }),
          barX(rows, {
            id: stacked ? 'penguins stacked' : 'penguins grouped',
            y: 'species',
            ...(stacked
              ? { x1: 'countStart', x2: 'countEnd' }
              : { x: 'penguins', layout: groupBars({ scale: groupScale }) }),
            color: 'sex',
            inset: 1,
            radius: stacked ? 0 : 2,
          }),
        ],
    x: vertical
      ? {
          scale: categoryScale,
          axis: { tickLabels: { rotate: width < 620 ? -28 : 0 } },
        }
      : {
          scale: scaleLinear,
          nice: 5,
          grid: true,
          axis: { ticks: { count: 5 }, label: 'Penguins' },
        },
    y: vertical
      ? {
          scale: scaleLinear,
          nice: 5,
          grid: true,
          axis: { ticks: { count: 5 }, label: 'Penguins' },
        }
      : {
          scale: categoryScale,
        },
    color: {
      scale: scaleOrdinal<string, string>()
        .domain([...penguinSexes])
        .range(penguinColors),
      legend: colorLegend({ label: 'Sex' }),
    },
  }))
}

export const downloadsChart = defineChart({
  marks: [
    lineY(downloads, {
      id: '@observablehq/cars downloads',
      x: 'date',
      y: 'downloads',
      curve: d3Curve(curveMonotoneX),
      stroke: 'var(--ts-chart-1, #2563eb)',
    }),
  ],
  x: { scale: scaleUtc, axis: { ticks: { count: 6 } } },
  y: {
    scale: scaleLinear,
    nice: 5,
    grid: true,
    axis: { ticks: { count: 5 }, label: 'Daily downloads' },
  },
})

export const downloadAreaChart = defineChart({
  marks: [
    areaY(downloads, {
      id: '@observablehq/cars download area',
      x: 'date',
      y: 'downloads',
      fill: 'var(--ts-chart-4, #8b5cf6)',
      fillOpacity: 0.16,
      curve: d3Curve(curveMonotoneX),
    }),
    ruleY([0], { strokeOpacity: 0.2 }),
    lineY(downloads, {
      id: '@observablehq/cars downloads',
      x: 'date',
      y: 'downloads',
      curve: d3Curve(curveMonotoneX),
      stroke: 'var(--ts-chart-4, #8b5cf6)',
    }),
  ],
  x: { scale: scaleUtc, nice: 7, axis: { ticks: { count: 7 } } },
  y: {
    scale: scaleLinear,
    nice: 5,
    axis: { ticks: { count: 5 }, label: 'Daily downloads' },
  },
})

const horsepowerRows = cars.filter((car) => car['power (hp)'] !== null)

export const horsepowerBins = bin<CarsRow, number>()
  .value((car) => car['power (hp)'] ?? Number.NaN)
  .thresholds(14)(horsepowerRows)

export const horsepowerChart = defineChart({
  marks: [
    rect(horsepowerBins, {
      id: 'horsepower',
      x: (entries) => ((entries.x0 ?? 0) + (entries.x1 ?? 0)) / 2,
      x1: (entries) => entries.x0 ?? 0,
      x2: (entries) => entries.x1 ?? entries.x0 ?? 0,
      y1: () => 0,
      y2: (entries) => entries.length,
      color: (entries) => entries.length,
      inset: 1,
      radius: 2,
    }),
  ],
  x: { scale: scaleLinear, nice: 7, axis: { label: 'Power (hp)' } },
  y: {
    scale: scaleLinear,
    nice: 5,
    axis: { ticks: { count: 5 }, label: 'Cars' },
  },
  color: {
    scale: () =>
      scaleLinear<string>()
        .range(['#d1fae5', '#10b981', '#064e3b'])
        .clamp(true),
    legend: colorGradientLegend({
      label: 'Cars per bin',
      steps: 24,
      format: (value) => String(Math.round(value)),
    }),
  },
})

export const carRankingData = cars
  .filter(
    (car): car is RankedCar =>
      car['economy (mpg)'] !== null && car['power (hp)'] !== null,
  )
  .sort((left, right) => right['power (hp)'] - left['power (hp)'])
  .slice(0, 8)

export function createRankingChart(metric: RankingMetric, accent: string) {
  const ranked = [...carRankingData].sort(
    (left, right) => right[metric] - left[metric],
  )

  return defineChart(({ width }) => {
    const ticks = width < 420 ? 4 : 6
    return {
      marks: [
        ruleX([0], { strokeOpacity: 0.2 }),
        barX(ranked, {
          id: 'car ranking',
          x: metric,
          y: 'name',
          fill: accent,
          radius: 4,
          inset: width < 420 ? 2 : 3,
        }),
      ],
      x: {
        scale: scaleLinear,
        nice: ticks,
        grid: true,
        axis: {
          label:
            width < 420
              ? undefined
              : metric === 'economy (mpg)'
                ? 'Fuel economy (mpg)'
                : 'Power (hp)',
        },
      },
      y: {
        scale: () => scaleBand<string>().paddingInner(0.24).paddingOuter(0.12),
      },
    }
  })
}

function selectIndustryWindow(windowIndex: number) {
  const normalized =
    ((windowIndex % industryWindowCount) + industryWindowCount) %
    industryWindowCount
  const start = industryWindowStarts[normalized] ?? 0
  const selectedDates = new Set(
    industryDates
      .slice(start, start + industryWindowMonths)
      .map((date) => date.getTime()),
  )

  return industries.filter(
    (row) =>
      selectedDates.has(row.date.getTime()) && isTrackedIndustry(row.industry),
  )
}

function stackIndustries(
  rows: readonly IndustriesRow[],
  mode: Exclude<IndustryHistoryMode, 'line'>,
): readonly IndustryInterval[] {
  const wideMonths = Array.from(
    group(rows, (row) => row.date.getTime()).values(),
    (monthRows): WideIndustryMonth => ({
      date: monthRows[0]?.date ?? new Date(0),
      byIndustry: new Map(monthRows.map((row) => [row.industry, row] as const)),
    }),
  )
  const layout = stack<WideIndustryMonth, string>()
    .keys([...trackedIndustries])
    .value((month, industry) => month.byIndustry.get(industry)?.unemployed ?? 0)

  if (mode === 'share') layout.offset(stackOffsetExpand)
  if (mode === 'stream') {
    layout.order(stackOrderInsideOut).offset(stackOffsetWiggle)
  }

  const layers = layout(wideMonths)
  const baseline =
    mode === 'stream'
      ? (min(layers, (layer) => min(layer, (point) => point[0])) ?? 0)
      : 0

  return layers.flatMap((series) =>
    series.flatMap((point): readonly IndustryInterval[] => {
      const source = point.data.byIndustry.get(series.key)
      return source
        ? [
            {
              ...source,
              lower: point[0] - baseline,
              upper: point[1] - baseline,
            },
          ]
        : []
    }),
  )
}

function penguinCounts(): readonly PenguinCount[] {
  const counts = new Map<string, number>()
  for (const row of penguins) {
    if (!isPenguinSex(row.sex)) continue
    const key = `${row.species}\u0000${row.sex}`
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }

  return penguinSpecies.flatMap((species) => {
    let countStart = 0
    return penguinSexes.map((sex): PenguinCount => {
      const penguinCount = counts.get(`${species}\u0000${sex}`) ?? 0
      const point = {
        species,
        sex,
        penguins: penguinCount,
        countStart,
        countEnd: countStart + penguinCount,
      }
      countStart = point.countEnd
      return point
    })
  })
}

function isTrackedIndustry(
  industry: string,
): industry is (typeof trackedIndustries)[number] {
  return trackedIndustries.some((candidate) => candidate === industry)
}

function isPenguinSex(sex: string | null): sex is PenguinSex {
  return sex === 'FEMALE' || sex === 'MALE'
}

const monthYear = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})
const formatNumber = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
}).format
const formatPercent = new Intl.NumberFormat('en-US', {
  style: 'percent',
  maximumFractionDigits: 0,
}).format

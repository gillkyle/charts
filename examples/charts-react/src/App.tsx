import * as React from 'react'
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from 'motion/react'
import {
  createFinanceWaterfallChart,
  createGapminderChart,
  downloadAreaChart,
  downloadsChart,
  financeSlideCount,
  financeSlides,
  formatGapminderIncome,
  formatGapminderPopulation,
  gapminderDataSources,
  gapminderRegionColors,
  illustrativeGapminderYearFrames,
  loadGapminderYearFrames,
  createIndustryHistoryChart,
  createNpmDownloadsChart,
  createPenguinChart,
  createRankingChart,
  horsepowerChart,
  industryWindowCount,
  industryWindowLabel,
  npmDownloadWeekCount,
  npmDownloadWeeks,
  type BarOrientation,
  type DownloadsRow,
  type FinanceWaterfallPoint,
  type GapminderRow,
  type HorsepowerBin,
  type IndustryHistoryMode,
  type IndustriesRow,
  type NpmDownloadsRow,
  type PenguinCount,
} from './charts'
import { defineChart } from '@tanstack/charts'
import { motion as chartMotion } from '@tanstack/charts/motion'
import { tooltip } from '@tanstack/charts/tooltip'
import { Chart, type ChartPoint } from '@tanstack/react-charts'
import { Chart as MotionChart } from '@tanstack/react-charts/core'

const financeStoryVariants = {
  hidden: { opacity: 0, x: 22 },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      type: 'spring',
      stiffness: 170,
      damping: 26,
      delayChildren: 0.08,
      staggerChildren: 0.06,
    },
  },
  exit: {
    opacity: 0,
    x: -18,
    transition: { duration: 0.16 },
  },
} satisfies Variants

const financeStoryItemVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0 },
}

const financeRenderer = chartMotion<FinanceWaterfallPoint>()
const npmRenderer = chartMotion<NpmDownloadsRow>()
const gapminderRenderer = chartMotion<GapminderRow>()

const interactiveDownloadsChart = defineChart(downloadsChart, {
  tooltip: {
    use: tooltip,
    placement: ['top', 'right', 'left', 'bottom'],
    items: [
      {
        channel: 'y',
        label: 'Downloads',
        text: (point) => point.yValue.toLocaleString(),
      },
      'x',
    ],
  },
})
const interactiveHorsepowerChart = defineChart(horsepowerChart, {
  tooltip: {
    use: tooltip,
    format: (point) =>
      `${point.datum.x0?.toFixed(0)}–${point.datum.x1?.toFixed(0)} hp · ${point.datum.length} cars`,
  },
})
const interactiveDownloadAreaChart = defineChart(downloadAreaChart, {
  tooltip,
})

export function App() {
  const [theme, setTheme] = React.useState<'light' | 'dark'>('light')
  const [download, setDownload] =
    React.useState<ChartPoint<DownloadsRow> | null>(null)
  const [areaDownload, setAreaDownload] =
    React.useState<ChartPoint<DownloadsRow> | null>(null)
  const [horsepower, setHorsepower] =
    React.useState<ChartPoint<HorsepowerBin> | null>(null)
  const [rankingRound, setRankingRound] = React.useState(0)
  const [financeSlideIndex, setFinanceSlideIndex] = React.useState(0)
  const [financeFocus, setFinanceFocus] =
    React.useState<ChartPoint<FinanceWaterfallPoint> | null>(null)
  const [npmWeekIndex, setNpmWeekIndex] = React.useState(0)
  const [npmPlaying, setNpmPlaying] = React.useState(false)
  const [npmFocus, setNpmFocus] =
    React.useState<ChartPoint<NpmDownloadsRow> | null>(null)
  const [gapminderYearIndex, setGapminderYearIndex] = React.useState(0)
  const [gapminderPlaying, setGapminderPlaying] = React.useState(false)
  const [gapminderFrames, setGapminderFrames] = React.useState(
    illustrativeGapminderYearFrames,
  )
  const [gapminderDataStatus, setGapminderDataStatus] = React.useState<
    'loading' | 'ready' | 'fallback'
  >('loading')
  const [industryWindow, setIndustryWindow] = React.useState(0)
  const [historyMode, setHistoryMode] =
    React.useState<IndustryHistoryMode>('line')
  const [historyZoomed, setHistoryZoomed] = React.useState(false)
  const [barOrientation, setBarOrientation] =
    React.useState<BarOrientation>('vertical')
  const [barsStacked, setBarsStacked] = React.useState(false)
  const shouldReduceMotion = useReducedMotion()
  const financeSlide = financeSlides[financeSlideIndex] ?? financeSlides[0]
  const npmWeek = npmDownloadWeeks[npmWeekIndex] ?? npmDownloadWeeks[0]!
  const npmWeekDate = formatNpmDateParts(npmWeek.date)
  const gapminderYearFrameCount = gapminderFrames.length
  const gapminderFrame =
    gapminderFrames[gapminderYearIndex] ?? gapminderFrames[0]!
  const financeDefinition = React.useMemo(
    () =>
      defineChart(createFinanceWaterfallChart(financeSlide), {
        focus: 'nearest',
        motion: {
          transition: {
            type: 'spring',
            stiffness: 170,
            damping: 26,
            mass: 1,
          },
        },
        tooltip: {
          use: tooltip,
          format: (point) =>
            `${point.datum.label}: ${formatFinanceAmount(point.datum.amount)} · ${formatFinanceAmount(point.datum.end)} running total`,
        },
      }),
    [financeSlide],
  )
  const npmDefinition = React.useMemo(
    () =>
      defineChart(createNpmDownloadsChart(npmWeek), {
        focus: 'nearest',
        motion: {
          transition: {
            type: 'spring',
            stiffness: 110,
            damping: 25,
            mass: 1.1,
          },
        },
        tooltip: {
          use: tooltip,
          format: (point) =>
            `${point.datum.packageName}: ${formatNpmDownloads(point.datum.downloads)} weekly downloads`,
        },
      }),
    [npmWeek],
  )
  const gapminderDefinition = React.useMemo(
    () =>
      defineChart(createGapminderChart(gapminderFrame), {
        motion: {
          transition: {
            type: 'spring',
            stiffness: 105,
            damping: 25,
            mass: 1.2,
          },
        },
        tooltip: {
          use: tooltip,
          format: (point) =>
            `${point.datum.country} · ${formatGapminderIncome(point.datum.gdpPerCapita)} GDP · ${Math.round(point.datum.lifeExpectancy)} years · ${formatGapminderPopulation(point.datum.population)}`,
        },
      }),
    [gapminderFrame],
  )
  const rankingMetric: 'power (hp)' | 'economy (mpg)' =
    rankingRound % 2 === 0 ? 'power (hp)' : 'economy (mpg)'
  const rankingDefinition = React.useMemo(
    () =>
      defineChart(
        createRankingChart(rankingMetric, 'var(--ts-chart-4, #8b5cf6)'),
        {
          animate: { duration: 420, easing: 'ease-in-out' },
          tooltip: {
            use: tooltip,
            format: (point) =>
              `${point.yValue}: ${point.xValue.toLocaleString()}`,
          },
        },
      ),
    [rankingMetric],
  )
  const industryHistoryDefinition = React.useMemo(
    () =>
      defineChart(
        createIndustryHistoryChart(historyMode, industryWindow, historyZoomed),
        {
          animate: { duration: 500, easing: 'ease-out' },
          focus: 'group-x',
          tooltip: { use: tooltip, formatGroup: formatIndustryGroup },
        },
      ),
    [historyMode, historyZoomed, industryWindow],
  )
  const penguinDefinition = React.useMemo(
    () =>
      defineChart(createPenguinChart(barOrientation, barsStacked), {
        animate: { duration: 500, easing: 'ease-out' },
        focus: barOrientation === 'vertical' ? 'group-x' : 'group-y',
        tooltip: { use: tooltip, format: formatPenguinPoint },
      }),
    [barOrientation, barsStacked],
  )

  React.useEffect(() => {
    setFinanceFocus(null)
  }, [financeSlide])

  React.useEffect(() => {
    setNpmFocus(null)
  }, [npmWeek])

  React.useEffect(() => {
    let cancelled = false

    void loadGapminderYearFrames()
      .then((frames) => {
        if (cancelled) return
        if (frames.length === 0) {
          throw new Error('Gapminder data returned no complete frames')
        }
        setGapminderFrames(frames)
        setGapminderYearIndex(0)
        setGapminderDataStatus('ready')
      })
      .catch(() => {
        if (!cancelled) setGapminderDataStatus('fallback')
      })

    return () => {
      cancelled = true
    }
  }, [])

  React.useEffect(() => {
    if (!gapminderPlaying) return

    const timeout = window.setTimeout(() => {
      setGapminderYearIndex((index) => {
        const nextIndex = index + 1
        if (nextIndex >= gapminderYearFrameCount) {
          setGapminderPlaying(false)
          return index
        }
        return nextIndex
      })
    }, 92)

    return () => window.clearTimeout(timeout)
  }, [gapminderPlaying, gapminderYearIndex, gapminderYearFrameCount])

  React.useEffect(() => {
    if (!npmPlaying) return

    const timeout = window.setTimeout(() => {
      setNpmWeekIndex((index) => {
        const nextIndex = index + 1
        if (nextIndex >= npmDownloadWeekCount) {
          setNpmPlaying(false)
          return index
        }
        return nextIndex
      })
    }, 115)

    return () => window.clearTimeout(timeout)
  }, [npmPlaying, npmWeekIndex])

  const moveFinanceSlide = (direction: -1 | 1) => {
    setFinanceSlideIndex(
      (index) => (index + direction + financeSlideCount) % financeSlideCount,
    )
  }

  const toggleNpmPlayback = () => {
    if (npmPlaying) {
      setNpmPlaying(false)
      return
    }

    if (npmWeekIndex >= npmDownloadWeekCount - 1) {
      setNpmWeekIndex(0)
    }
    setNpmPlaying(true)
  }

  const resetNpmTimeline = () => {
    setNpmPlaying(false)
    setNpmWeekIndex(0)
  }

  const toggleGapminderPlayback = () => {
    if (gapminderPlaying) {
      setGapminderPlaying(false)
      return
    }

    if (gapminderYearIndex >= gapminderYearFrameCount - 1) {
      setGapminderYearIndex(0)
    }
    setGapminderPlaying(true)
  }

  const resetGapminderTimeline = () => {
    setGapminderPlaying(false)
    setGapminderYearIndex(0)
  }

  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light'
    document.documentElement.dataset.theme = nextTheme
    setTheme(nextTheme)
  }

  return (
    <main className="demo">
      <header className="demo__header">
        <div>
          <h1>TanStack Charts with React</h1>
          <p className="demo__lede">
            React owns state and lifecycle. The charts read pinned Observable
            datasets with their original fields.
          </p>
        </div>
        <button className="theme-toggle" type="button" onClick={toggleTheme}>
          Use {theme === 'light' ? 'dark' : 'light'} mode
        </button>
      </header>

      <div className="demo__grid">
        <section className="chart-card chart-card--feature finance-waterfall-card">
          <div className="chart-card__header">
            <div>
              <h2>Finance waterfall · Motion for React</h2>
              <p className="chart-card__meta">
                A revenue-to-profit bridge that reveals each bar with
                chart-owned enter/exit geometry and Motion-owned slide
                choreography.
              </p>
            </div>
            <span className="chart-card__badge">keyed enter · exit</span>
          </div>

          <div className="finance-waterfall__toolbar">
            <div
              className="finance-waterfall__navigation"
              aria-label="Finance waterfall slides"
            >
              <motion.button
                className="chart-action"
                type="button"
                whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                onClick={() => moveFinanceSlide(-1)}
              >
                Previous
              </motion.button>
              <motion.button
                className="chart-action"
                type="button"
                whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                onClick={() => moveFinanceSlide(1)}
              >
                Next
              </motion.button>
            </div>
            <div
              className="finance-waterfall__steps"
              aria-label="Choose a finance stage"
            >
              {financeSlides.map((slide, index) => (
                <motion.button
                  className="finance-waterfall__step"
                  data-active={financeSlideIndex === index || undefined}
                  key={slide.id}
                  type="button"
                  aria-label={`Show ${slide.period}`}
                  aria-pressed={financeSlideIndex === index}
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.9 }}
                  onClick={() => setFinanceSlideIndex(index)}
                >
                  {index + 1}
                </motion.button>
              ))}
            </div>
          </div>

          <div className="finance-waterfall__layout">
            <div className="finance-waterfall__chart">
              <MotionChart
                renderer={financeRenderer}
                definition={financeDefinition}
                height={420}
                initialWidth={760}
                ariaLabel={`${financeSlide.period} finance waterfall from revenue to net profit`}
                onFocusChange={setFinanceFocus}
              />
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                className="finance-waterfall__story"
                key={financeSlide.id}
                variants={financeStoryVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                <motion.p
                  className="finance-waterfall__period"
                  variants={financeStoryItemVariants}
                >
                  {financeSlide.period}
                </motion.p>
                <motion.h3 variants={financeStoryItemVariants}>
                  {financeSlide.title}
                </motion.h3>
                <motion.p
                  className="finance-waterfall__summary"
                  variants={financeStoryItemVariants}
                >
                  {financeSlide.summary}
                </motion.p>
                <div className="finance-waterfall__stats">
                  <motion.div
                    className="finance-waterfall__stat"
                    variants={financeStoryItemVariants}
                  >
                    <span>Revenue</span>
                    <strong>
                      {formatFinanceAmount(
                        financeSlide.changes[0]?.amount ?? 0,
                      )}
                    </strong>
                  </motion.div>
                  <motion.div
                    className="finance-waterfall__stat"
                    variants={financeStoryItemVariants}
                  >
                    <span>
                      {financeSlide.showTotal ? 'Net profit' : 'Running total'}
                    </span>
                    <strong>
                      {formatFinanceAmount(
                        financeSlide.changes.reduce(
                          (total, change) => total + change.amount,
                          0,
                        ),
                      )}
                    </strong>
                  </motion.div>
                  <motion.div
                    className="finance-waterfall__stat"
                    variants={financeStoryItemVariants}
                  >
                    <span>
                      {financeSlide.showTotal ? 'Margin' : 'Bars visible'}
                    </span>
                    <strong>
                      {financeSlide.showTotal
                        ? formatFinancePercent(
                            financeSlide.changes.reduce(
                              (total, change) => total + change.amount,
                              0,
                            ) / (financeSlide.changes[0]?.amount ?? 1),
                          )
                        : `${financeSlide.changes.length} / ${financeSlides[financeSlides.length - 1]?.changes.length ?? 0}`}
                    </strong>
                  </motion.div>
                </div>
                <motion.p
                  className="finance-waterfall__focus"
                  variants={financeStoryItemVariants}
                >
                  {financeFocus
                    ? `${financeFocus.datum.label}: ${formatFinanceAmount(financeFocus.datum.amount)}`
                    : 'Hover or focus a bar to inspect the bridge.'}
                </motion.p>
              </motion.div>
            </AnimatePresence>
          </div>

          <p className="finance-waterfall__caption">
            Each stage adds one keyed bar, and moving backward removes it. The
            chart stays mounted so the optional motion renderer can reconcile
            keyed bars, while Motion staggers the changing story panel. Toggle
            reduced motion to see both layers respect the preference.
          </p>
        </section>

        <section className="chart-card chart-card--feature npm-racing-card">
          <div className="chart-card__header">
            <div>
              <h2>Chart libraries · npm downloads race</h2>
              <p className="chart-card__meta">
                Five years of weekly snapshots with deliberate surges, dropouts,
                and dominance windows.
              </p>
            </div>
            <span className="chart-card__badge">260 weeks · race regimes</span>
          </div>

          <div className="npm-racing__headline">
            <div>
              <span className="npm-racing__eyebrow">Week of</span>
              <strong
                className="npm-racing__date"
                aria-label={npmWeekDate.label}
              >
                <span className="npm-racing__date-month" aria-hidden="true">
                  {npmWeekDate.month}
                </span>
                <span className="npm-racing__date-day-slot" aria-hidden="true">
                  <AnimatePresence mode="sync" initial={false}>
                    <motion.span
                      className="npm-racing__date-day"
                      key={npmWeekDate.day}
                      initial={
                        shouldReduceMotion
                          ? { opacity: 0 }
                          : { opacity: 0, y: 6 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      exit={
                        shouldReduceMotion
                          ? { opacity: 0 }
                          : {
                              opacity: 0,
                              y: -6,
                              transition: { duration: 0.05, ease: 'easeOut' },
                            }
                      }
                      transition={
                        shouldReduceMotion
                          ? { duration: 0 }
                          : { duration: 0.08, ease: 'easeOut' }
                      }
                    >
                      {npmWeekDate.day}
                    </motion.span>
                  </AnimatePresence>
                </span>
                <span className="npm-racing__date-year" aria-hidden="true">
                  , {npmWeekDate.year}
                </span>
              </strong>
            </div>
            <p className="npm-racing__focus">
              {npmFocus
                ? `${npmFocus.datum.library}: ${formatNpmDownloads(npmFocus.datum.downloads)} downloads`
                : 'Play the timeline or drag the scrubber to race the rankings.'}
            </p>
          </div>

          <MotionChart
            renderer={npmRenderer}
            definition={npmDefinition}
            height={390}
            initialWidth={1040}
            ariaLabel={`Chart library weekly npm download rankings for ${formatNpmWeek(npmWeek.date)}`}
            onFocusChange={setNpmFocus}
          />

          <div className="npm-racing__controls">
            <div className="npm-racing__buttons">
              <motion.button
                className="chart-action npm-racing__play"
                type="button"
                whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                onClick={toggleNpmPlayback}
                aria-label={
                  npmPlaying
                    ? 'Pause npm download timeline'
                    : 'Play npm download timeline'
                }
              >
                {npmPlaying ? 'Pause' : 'Play'}
              </motion.button>
              <button
                className="chart-action"
                type="button"
                onClick={resetNpmTimeline}
              >
                Reset
              </button>
            </div>

            <div className="npm-racing__scrubber">
              <div className="npm-racing__scrubber-labels">
                <span>{formatNpmWeek(npmDownloadWeeks[0]!.date)}</span>
                <output htmlFor="npm-download-timeline">
                  {npmWeekIndex + 1} / {npmDownloadWeekCount}
                </output>
                <span>
                  {formatNpmWeek(
                    npmDownloadWeeks[npmDownloadWeekCount - 1]!.date,
                  )}
                </span>
              </div>
              <input
                id="npm-download-timeline"
                className="npm-racing__scrubber-input"
                type="range"
                min={0}
                max={npmDownloadWeekCount - 1}
                step={1}
                value={npmWeekIndex}
                onChange={(event) =>
                  setNpmWeekIndex(Number(event.target.value))
                }
                aria-label="Scrub weekly npm download timeline"
                aria-valuetext={formatNpmWeek(npmWeek.date)}
              />
            </div>
          </div>

          <p className="npm-racing__caption">
            This is a deterministic five-year illustrative timeline generated
            from the five pinned comparison packages. Replace the local
            snapshots with npm download API responses when this example needs
            live data.
          </p>
        </section>

        <section className="chart-card chart-card--feature gapminder-card">
          <div className="chart-card__header">
            <div>
              <h2>Animated scatter plot · A Gapminder-style bubble story</h2>
              <p className="chart-card__meta">
                Income, health, population, and region move together across{' '}
                {gapminderYearFrameCount} annual frames from the official
                Gapminder Fast Track dataset.
              </p>
            </div>
            <span className="chart-card__badge">
              {gapminderFrame.rows.length} countries ·{' '}
              {gapminderFrames[0]?.year}–
              {gapminderFrames[gapminderYearFrameCount - 1]?.year}
            </span>
          </div>

          <div className="gapminder__chart-shell">
            <div className="gapminder__income-levels" aria-hidden="true">
              <span>INCOME LEVEL 1</span>
              <span>LEVEL 2</span>
              <span>LEVEL 3</span>
              <span>LEVEL 4</span>
            </div>
            <motion.span
              className="gapminder__year"
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0.3 }}
              animate={{ opacity: 1 }}
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : { duration: 0.12, ease: 'easeOut' }
              }
              aria-hidden="true"
            >
              {gapminderFrame.year}
            </motion.span>
            <MotionChart
              renderer={gapminderRenderer}
              definition={gapminderDefinition}
              height={500}
              initialWidth={1040}
              ariaLabel={`Animated bubble chart for ${gapminderFrame.year}: GDP per capita, life expectancy, population, and world region`}
            />
            <span className="gapminder__data-doubts" aria-hidden="true">
              DATA DOUBTS
            </span>
          </div>

          <div className="gapminder__controls">
            <div className="gapminder__buttons">
              <motion.button
                className="chart-action gapminder__play"
                type="button"
                whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                onClick={toggleGapminderPlayback}
                aria-label={
                  gapminderPlaying
                    ? 'Pause animated bubble chart'
                    : 'Play animated bubble chart'
                }
              >
                {gapminderPlaying ? 'Pause' : 'Play'}
              </motion.button>
              <button
                className="chart-action"
                type="button"
                onClick={resetGapminderTimeline}
              >
                Reset
              </button>
            </div>

            <div className="gapminder__scrubber">
              <div className="gapminder__scrubber-labels">
                <span>{gapminderFrames[0]?.year}</span>
                <output htmlFor="gapminder-timeline">
                  {gapminderFrame.year}
                </output>
                <span>
                  {gapminderFrames[gapminderYearFrameCount - 1]?.year}
                </span>
              </div>
              <input
                id="gapminder-timeline"
                className="gapminder__scrubber-input"
                type="range"
                min={0}
                max={gapminderYearFrameCount - 1}
                step={1}
                value={gapminderYearIndex}
                onChange={(event) => {
                  setGapminderPlaying(false)
                  setGapminderYearIndex(Number(event.target.value))
                }}
                aria-label="Scrub animated bubble chart timeline"
                aria-valuetext={`Year ${gapminderFrame.year}`}
              />
            </div>
          </div>

          <div className="gapminder__legend" aria-label="World regions">
            {Object.entries(gapminderRegionColors).map(([region, color]) => (
              <span key={region}>
                <i style={{ backgroundColor: color }} aria-hidden="true" />
                {region}
              </span>
            ))}
          </div>

          <p className="gapminder__caption">
            The chart keeps every country keyed while Motion springs each dot
            between its previous and next position. The oversized year is a
            separate Motion layer, so the annotation updates without changing
            the plot layout.{' '}
            {gapminderDataStatus === 'loading' &&
              'Loading the official series… '}
            {gapminderDataStatus === 'fallback' &&
              'The remote series was unavailable, so the local fallback is shown. '}
            {gapminderDataStatus === 'ready' && 'Using the official series. '}
            Sources:{' '}
            <a
              href={gapminderDataSources.gdpPerCapita}
              target="_blank"
              rel="noreferrer"
            >
              GDP per capita
            </a>
            ,{' '}
            <a
              href={gapminderDataSources.lifeExpectancy}
              target="_blank"
              rel="noreferrer"
            >
              life expectancy
            </a>
            ,{' '}
            <a
              href={gapminderDataSources.population}
              target="_blank"
              rel="noreferrer"
            >
              population
            </a>
            , and{' '}
            <a
              href={gapminderDataSources.countries}
              target="_blank"
              rel="noreferrer"
            >
              country regions
            </a>
            .
          </p>
        </section>

        <section className="chart-card chart-card--feature">
          <div className="chart-card__header">
            <div>
              <h2>Unemployment by industry</h2>
              <p className="chart-card__meta">
                {industryWindowLabel(industryWindow)} · BLS monthly estimates
              </p>
            </div>
            <button
              className="chart-action"
              type="button"
              onClick={() =>
                setIndustryWindow(
                  (windowIndex) => (windowIndex + 1) % industryWindowCount,
                )
              }
            >
              Next period
            </button>
          </div>
          <div
            className="chart-controls"
            aria-label="Industry history chart options"
          >
            {(['line', 'stacked', 'share', 'stream'] as const).map((mode) => (
              <button
                className="chart-control"
                data-active={historyMode === mode || undefined}
                type="button"
                key={mode}
                onClick={() => setHistoryMode(mode)}
              >
                {mode}
              </button>
            ))}
            <button
              className="chart-control"
              data-active={historyZoomed || undefined}
              type="button"
              onClick={() => setHistoryZoomed((zoomed) => !zoomed)}
            >
              zoom
            </button>
          </div>
          <Chart
            definition={industryHistoryDefinition}
            height={410}
            initialWidth={1040}
            ariaLabel={`Monthly unemployment for three industries shown as a ${historyMode} chart`}
          />
        </section>

        <section className="chart-card chart-card--feature">
          <div className="chart-card__header">
            <div>
              <h2>Palmer penguins by species and sex</h2>
              <p className="chart-card__meta">
                Counts are aggregated from the original penguin observations.
              </p>
            </div>
            <span className="chart-card__badge">344 observations</span>
          </div>
          <div className="chart-controls" aria-label="Penguin chart options">
            <button
              className="chart-control"
              data-active={!barsStacked || undefined}
              type="button"
              onClick={() => setBarsStacked(false)}
            >
              grouped
            </button>
            <button
              className="chart-control"
              data-active={barsStacked || undefined}
              type="button"
              onClick={() => setBarsStacked(true)}
            >
              stacked
            </button>
            <button
              className="chart-control"
              data-active={barOrientation === 'vertical' || undefined}
              type="button"
              onClick={() => setBarOrientation('vertical')}
            >
              vertical
            </button>
            <button
              className="chart-control"
              data-active={barOrientation === 'horizontal' || undefined}
              type="button"
              onClick={() => setBarOrientation('horizontal')}
            >
              horizontal
            </button>
          </div>
          <Chart
            definition={penguinDefinition}
            height={430}
            initialWidth={1040}
            ariaLabel={`${barsStacked ? 'Stacked' : 'Grouped'} ${barOrientation} penguin counts by species and sex`}
          />
        </section>

        <section className="chart-card">
          <div className="chart-card__header">
            <div>
              <h2>@observablehq/cars downloads</h2>
              <p className="chart-card__meta">
                {download
                  ? `${formatDate(download.xValue)}: ${download.yValue.toLocaleString()}`
                  : 'Move over a point to inspect it.'}
              </p>
            </div>
            <span className="chart-card__badge">npm download snapshot</span>
          </div>
          <Chart
            definition={interactiveDownloadsChart}
            height={330}
            initialWidth={760}
            ariaLabel="Daily @observablehq/cars downloads"
            onFocusChange={setDownload}
          />
        </section>

        <section className="chart-card">
          <div className="chart-card__header">
            <div>
              <h2>Automobile horsepower</h2>
              <p className="chart-card__meta">
                {horsepower
                  ? `${horsepower.datum.x0?.toFixed(0)}–${horsepower.datum.x1?.toFixed(0)} hp: ${horsepower.datum.length} cars`
                  : 'D3 bins the 1983 ASA automobile rows.'}
              </p>
            </div>
            <span className="chart-card__badge">bin · rect</span>
          </div>
          <Chart
            definition={interactiveHorsepowerChart}
            height={320}
            initialWidth={760}
            ariaLabel="Automobile horsepower distribution"
            onFocusChange={setHorsepower}
          />
        </section>

        <section className="chart-card">
          <div className="chart-card__header">
            <div>
              <h2>Downloads area</h2>
              <p className="chart-card__meta">
                {areaDownload
                  ? `${formatDate(areaDownload.xValue)}: ${areaDownload.yValue.toLocaleString()}`
                  : 'The same raw download rows feed an area and line.'}
              </p>
            </div>
            <span className="chart-card__badge">area · line</span>
          </div>
          <Chart
            definition={interactiveDownloadAreaChart}
            height={320}
            initialWidth={760}
            ariaLabel="Daily @observablehq/cars downloads area"
            onFocusChange={setAreaDownload}
          />
        </section>

        <section className="chart-card">
          <div className="chart-card__header">
            <div>
              <h2>Automobile ranking</h2>
              <p className="chart-card__meta">
                Ranked by{' '}
                {rankingMetric === 'power (hp)'
                  ? 'power (hp)'
                  : 'fuel economy (mpg)'}
                .
              </p>
            </div>
            <button
              className="chart-action"
              type="button"
              onClick={() => setRankingRound((round) => round + 1)}
            >
              Change metric
            </button>
          </div>
          <Chart
            definition={rankingDefinition}
            height={360}
            initialWidth={760}
            ariaLabel="Automobiles ranked by power or fuel economy"
            ariaDescription="A horizontal ranking that reorders the same automobile rows when its metric changes."
          />
        </section>
      </div>
    </main>
  )
}

function formatDate(value: string | number | Date) {
  return value instanceof Date
    ? value.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : String(value)
}

const npmDownloadsNumber = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1,
})

function formatNpmDownloads(value: number) {
  return npmDownloadsNumber.format(value)
}

function formatNpmWeek(value: Date) {
  return value.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

function formatNpmDateParts(value: Date) {
  return {
    label: formatNpmWeek(value),
    month: value.toLocaleDateString('en-US', {
      month: 'short',
      timeZone: 'UTC',
    }),
    day: String(value.getUTCDate()).padStart(2, '0'),
    year: String(value.getUTCFullYear()),
  }
}

function formatIndustryGroup(points: readonly ChartPoint<IndustriesRow>[]) {
  const first = points[0]
  if (!first) return ''
  const heading =
    first.xValue instanceof Date
      ? first.xValue.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          timeZone: 'UTC',
        })
      : String(first.xValue)
  return `${heading}\n${points
    .map(
      (point) =>
        `${point.datum.industry}: ${point.datum.unemployed.toLocaleString()} thousand`,
    )
    .join('\n')}`
}

function formatPenguinPoint(point: ChartPoint<PenguinCount>) {
  return `${point.datum.species} · ${point.datum.sex.toLowerCase()}: ${point.datum.penguins} penguins`
}

const financeAmount = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})
const financePercent = new Intl.NumberFormat('en-US', {
  style: 'percent',
  maximumFractionDigits: 1,
})

function formatFinanceAmount(value: number) {
  return financeAmount.format(value * 1000)
}

function formatFinancePercent(value: number) {
  return financePercent.format(value)
}

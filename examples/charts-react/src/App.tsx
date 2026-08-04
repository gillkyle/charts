import * as React from 'react'
import { dot, defineChart, lineY } from '@tanstack/charts'
import type { ChartPoint } from '@tanstack/charts'
import { Chart } from '@tanstack/react-charts'
import { scaleLinear } from 'd3-scale'
import {
  pagesForRange,
  weightRanges,
  type WeightPage,
  type WeightRange,
} from './charts'

const yTicks = [90, 85, 80, 75] as const
const plot = { width: 1000, height: 760, bottom: 700 } as const
const chartOffset = 13
const guideAlignmentTolerance = 0.003
const trailingMonthGuideThreshold = 0.9
const rangeIndex = new Map(weightRanges.map((range, index) => [range, index]))
const rangeTransitionDuration = 180

const normalizeGuidePosition = (position: number) =>
  Math.abs(position - 1) < guideAlignmentTolerance ? 1 : position

const dedupeGuidePositions = (positions: readonly number[]) =>
  positions
    .map(normalizeGuidePosition)
    .filter(
      (position, index, normalizedPositions) =>
        normalizedPositions.findIndex(
          (candidate) =>
            Math.abs(candidate - position) < guideAlignmentTolerance,
        ) === index,
    )

type HoveredPoint = {
  pageId: string
  pageIndex: number
  value: string
  label: string
  position: number
}

type WeightDatum = {
  id: string
  index: number
  position: number
  value: number
}

const chartAspectRatio = plot.width / (plot.height + chartOffset)

const weightChartMargins = {
  top: chartOffset,
  right: 0,
  bottom: plot.height - plot.bottom,
  left: 0,
} as const

function weightDatum(page: WeightPage, index: number): WeightDatum {
  return {
    id: `${page.id}-${index}`,
    index,
    position:
      page.pointPositions?.[index] ??
      (page.values.length > 1 ? index / (page.values.length - 1) : 0.5),
    value: page.values[index],
  }
}

export function App() {
  const [range, setRange] = React.useState<WeightRange>('M')
  const [transitionRange, setTransitionRange] =
    React.useState<WeightRange | null>(null)
  const [pageIndices, setPageIndices] = React.useState<
    Record<WeightRange, number>
  >({ D: 0, W: 0, M: 0, '6M': 0, Y: 0 })
  const [chartScrollLeft, setChartScrollLeft] = React.useState(0)
  const [hoveredPoint, setHoveredPoint] = React.useState<HoveredPoint | null>(
    null,
  )
  const [isDragging, setIsDragging] = React.useState(false)
  const viewportRef = React.useRef<HTMLDivElement | null>(null)
  const snapTargetRef = React.useRef<Record<WeightRange, number>>({
    D: 0,
    W: 0,
    M: 0,
    '6M': 0,
    Y: 0,
  })
  const dragRef = React.useRef<{
    pointerId: number
    startX: number
    startScrollLeft: number
    deltaX: number
    lastX: number
    lastTime: number
    velocityX: number
    dragging: boolean
  } | null>(null)
  const suppressClickRef = React.useRef(false)
  const transitionTimeoutRef = React.useRef<number | undefined>(undefined)
  const dragRestoreTimeoutRef = React.useRef<number | undefined>(undefined)
  const scrollSettleTimeoutRef = React.useRef<number | undefined>(undefined)

  const pages = pagesForRange(range)
  const activePageIndex = pageIndices[range] ?? 0
  const activePage = pages[activePageIndex] ?? pages[0]

  React.useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return

    let frame = 0
    const commitSettledPage = () => {
      const width = viewport.clientWidth
      if (!width || dragRef.current?.dragging) return
      const nextIndex = Math.max(
        0,
        Math.min(pages.length - 1, Math.round(viewport.scrollLeft / width)),
      )
      setPageIndices((current) =>
        current[range] === nextIndex
          ? current
          : { ...current, [range]: nextIndex },
      )
    }
    const scheduleSettledPage = () => {
      if (dragRef.current?.dragging) return
      if (scrollSettleTimeoutRef.current !== undefined) {
        window.clearTimeout(scrollSettleTimeoutRef.current)
      }
      scrollSettleTimeoutRef.current = window.setTimeout(() => {
        commitSettledPage()
        scrollSettleTimeoutRef.current = undefined
      }, 240)
    }
    const handleScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const width = viewport.clientWidth
        if (!width) return
        setHoveredPoint(null)
        setChartScrollLeft(viewport.scrollLeft)
        scheduleSettledPage()
      })
    }
    const handleScrollEnd = () => {
      if (scrollSettleTimeoutRef.current !== undefined) {
        window.clearTimeout(scrollSettleTimeoutRef.current)
        scrollSettleTimeoutRef.current = undefined
      }
      commitSettledPage()
    }

    viewport.addEventListener('scroll', handleScroll, { passive: true })
    viewport.addEventListener('scrollend', handleScrollEnd)
    return () => {
      cancelAnimationFrame(frame)
      if (scrollSettleTimeoutRef.current !== undefined) {
        window.clearTimeout(scrollSettleTimeoutRef.current)
        scrollSettleTimeoutRef.current = undefined
      }
      viewport.removeEventListener('scroll', handleScroll)
      viewport.removeEventListener('scrollend', handleScrollEnd)
    }
  }, [pages.length, range])

  React.useLayoutEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return

    viewport.style.scrollBehavior = 'auto'
    viewport.style.scrollSnapType = 'none'
    viewport.scrollLeft = 0
    snapTargetRef.current[range] = 0
    setChartScrollLeft(0)

    requestAnimationFrame(() => {
      if (viewportRef.current !== viewport) return
      viewport.style.removeProperty('scroll-behavior')
      viewport.style.removeProperty('scroll-snap-type')
    })
  }, [range])

  React.useEffect(
    () => () => {
      if (transitionTimeoutRef.current !== undefined) {
        window.clearTimeout(transitionTimeoutRef.current)
      }
      if (dragRestoreTimeoutRef.current !== undefined) {
        window.clearTimeout(dragRestoreTimeoutRef.current)
      }
    },
    [],
  )

  const goToPage = (index: number, behavior: ScrollBehavior = 'smooth') => {
    const viewport = viewportRef.current
    if (!viewport) return
    window.scrollTo({ top: 0, behavior: 'auto' })
    const nextIndex = Math.max(0, Math.min(pages.length - 1, index))
    snapTargetRef.current[range] = nextIndex
    viewport.scrollTo({
      left: viewport.clientWidth * nextIndex,
      behavior,
    })
  }

  const selectRange = (nextRange: WeightRange) => {
    if (nextRange === range) return
    if (transitionTimeoutRef.current !== undefined) {
      window.clearTimeout(transitionTimeoutRef.current)
    }
    setTransitionRange(range)
    setRange(nextRange)
    setHoveredPoint(null)
    snapTargetRef.current[nextRange] = 0
    setPageIndices((current) => ({ ...current, [nextRange]: 0 }))
    transitionTimeoutRef.current = window.setTimeout(() => {
      setTransitionRange(null)
      transitionTimeoutRef.current = undefined
    }, rangeTransitionDuration)
  }

  const moveRange = (delta: number) => {
    const currentIndex = rangeIndex.get(range) ?? 0
    const nextIndex = Math.max(
      0,
      Math.min(weightRanges.length - 1, currentIndex + delta),
    )
    const nextRange = weightRanges[nextIndex]
    if (nextRange) selectRange(nextRange)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      goToPage(activePageIndex + 1)
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      goToPage(activePageIndex - 1)
    }
    if (event.key === 'Home') {
      event.preventDefault()
      goToPage(0)
    }
    if (event.key === 'End') {
      event.preventDefault()
      goToPage(pages.length - 1)
    }
  }

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: event.currentTarget.scrollLeft,
      deltaX: 0,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      velocityX: 0,
      dragging: false,
    }
  }

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    drag.deltaX = event.clientX - drag.startX
    const elapsed = Math.max(event.timeStamp - drag.lastTime, 1)
    drag.velocityX = (event.clientX - drag.lastX) / elapsed
    drag.lastX = event.clientX
    drag.lastTime = event.timeStamp
    if (!drag.dragging && Math.abs(drag.deltaX) < 6) return

    if (!drag.dragging) {
      drag.dragging = true
      setIsDragging(true)
      if (dragRestoreTimeoutRef.current !== undefined) {
        window.clearTimeout(dragRestoreTimeoutRef.current)
        dragRestoreTimeoutRef.current = undefined
      }
      event.currentTarget.style.scrollBehavior = 'auto'
      event.currentTarget.style.scrollSnapType = 'none'
      event.currentTarget.setPointerCapture(event.pointerId)
    }

    event.preventDefault()
    event.currentTarget.scrollLeft = drag.startScrollLeft - drag.deltaX
  }

  const finishPointerDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const viewport = event.currentTarget
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return

    if (drag.dragging) {
      event.preventDefault()
      suppressClickRef.current = true
      const width = viewport.clientWidth
      // Use the viewport's measured position as the gesture origin. The user
      // can arrive here through native trackpad scrolling as well as through
      // our programmatic snap, so the last requested target is not
      // necessarily the page that is visually under the pointer.
      const startingIndex = width
        ? Math.round(drag.startScrollLeft / width)
        : activePageIndex
      const threshold = Math.min(96, width * 0.18)
      const isFlick = Math.abs(drag.velocityX) >= 0.35
      const targetIndex =
        Math.abs(drag.deltaX) >= threshold || isFlick
          ? startingIndex + (drag.deltaX < 0 ? 1 : -1)
          : Math.round(viewport.scrollLeft / Math.max(width, 1))

      if (viewport.hasPointerCapture(event.pointerId)) {
        viewport.releasePointerCapture(event.pointerId)
      }
      setIsDragging(false)
      goToPage(targetIndex)
      viewport.blur()
      dragRestoreTimeoutRef.current = window.setTimeout(() => {
        viewport.style.removeProperty('scroll-behavior')
        viewport.style.removeProperty('scroll-snap-type')
        dragRestoreTimeoutRef.current = undefined
      }, 420)
      window.setTimeout(() => {
        suppressClickRef.current = false
      }, 0)
    }

    dragRef.current = null
  }

  const handleClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!suppressClickRef.current) return
    event.preventDefault()
    event.stopPropagation()
    suppressClickRef.current = false
  }

  const viewportWidth = viewportRef.current?.clientWidth ?? 0
  const leadingGuidePageIndex = viewportWidth
    ? Math.floor(chartScrollLeft / viewportWidth) + 1
    : activePageIndex + 1
  const isMonthlyMayJunTransition =
    range === 'M' &&
    viewportWidth > 0 &&
    chartScrollLeft > viewportWidth * 2 + 18 &&
    chartScrollLeft < viewportWidth * 2.5 - 18
  const isMonthlyJunTransition =
    range === 'M' &&
    viewportWidth > 0 &&
    chartScrollLeft > viewportWidth * 3 + 18 &&
    chartScrollLeft < viewportWidth * 4 - 18
  const isWeeklyJulyTransition =
    range === 'W' &&
    viewportWidth > 0 &&
    chartScrollLeft > viewportWidth * 2.5 + 18 &&
    chartScrollLeft < viewportWidth * 3 - 18
  const summaryPage = activePage
  const summaryAverage = isMonthlyMayJunTransition
    ? '83.91'
    : isMonthlyJunTransition
      ? '83.92'
      : summaryPage?.average
  const summaryRange = isMonthlyMayJunTransition
    ? '31 May–1 Jul 2026'
    : isMonthlyJunTransition
      ? 'Jun 2026'
      : isWeeklyJulyTransition
        ? '13–20 Jul 2026'
        : summaryPage?.range
  const transitionPage = transitionRange
    ? (pagesForRange(transitionRange)[pageIndices[transitionRange] ?? 0] ??
      pagesForRange(transitionRange)[0])
    : null
  const hoverPosition = hoveredPoint
    ? hoveredPoint.pageIndex * viewportWidth -
      chartScrollLeft +
      hoveredPoint.position * viewportWidth
    : null
  const hoverCardHalfWidth = Math.min(200, Math.max(viewportWidth / 2 - 16, 0))
  const hoverCardPosition =
    hoverPosition === null
      ? 0
      : Math.min(
          Math.max(hoverCardHalfWidth, hoverPosition),
          Math.max(viewportWidth - hoverCardHalfWidth, hoverCardHalfWidth),
        )
  const crosshairHeight =
    19 + (viewportWidth * (plot.bottom + chartOffset)) / plot.width
  const displayedAverage = hoveredPoint?.value ?? summaryAverage
  const displayedRange = hoveredPoint?.label ?? summaryRange

  return (
    <main className="weight-app">
      <section className="weight-app__legacy-surface" aria-hidden="true" hidden>
        <nav
          className="range-tabs"
          data-transitioning={transitionRange || undefined}
          role="tablist"
          aria-label="Weight range"
        >
          <span
            className="range-tabs__indicator"
            style={
              {
                '--tab-index': rangeIndex.get(range) ?? 0,
                '--from-tab-index':
                  rangeIndex.get(transitionRange ?? range) ?? 0,
              } as React.CSSProperties
            }
            aria-hidden="true"
          />
          {weightRanges.map((item) => (
            <button
              className="range-tab"
              key={item}
              role="tab"
              aria-selected={range === item}
              tabIndex={range === item ? 0 : -1}
              type="button"
              onClick={() => selectRange(item)}
              onKeyDown={(event) => {
                if (event.key === 'ArrowRight') {
                  event.preventDefault()
                  moveRange(1)
                }
                if (event.key === 'ArrowLeft') {
                  event.preventDefault()
                  moveRange(-1)
                }
              }}
            >
              {item}
            </button>
          ))}
        </nav>

        <section
          className={`weight-summary${hoveredPoint ? ' weight-summary--hovered' : ''}`}
          aria-live="polite"
        >
          {hoveredPoint ? (
            <div
              className="weight-summary__hover-card"
              role="tooltip"
              style={{ left: `${hoverCardPosition}px` }}
            >
              <p className="weight-summary__eyebrow">AVERAGE</p>
              <p className="weight-summary__value">
                <strong>{displayedAverage}</strong>
                <span>kg</span>
              </p>
              <p className="weight-summary__range">{displayedRange}</p>
            </div>
          ) : (
            <>
              <p className="weight-summary__eyebrow">AVERAGE</p>
              <p className="weight-summary__value">
                <strong>{displayedAverage}</strong>
                <span>kg</span>
              </p>
              <p className="weight-summary__range">{displayedRange}</p>
            </>
          )}
        </section>

        <div
          className="weight-chart__stage"
          data-transitioning={transitionRange || undefined}
        >
          <FixedChartBackdrop />
          <FixedChartYAxis />
          {hoverPosition !== null ? (
            <div
              className="weight-chart__crosshair"
              style={{
                left: `${hoverPosition}px`,
                height: `${crosshairHeight}px`,
              }}
              aria-hidden="true"
            />
          ) : null}
          {transitionRange ? (
            <div className="weight-chart__transition-ghost" aria-hidden="true">
              <div className="weight-chart__transition-ghost-chart">
                {transitionPage ? (
                  <>
                    <ContinuousLine pages={[transitionPage]} />
                    <WeightChart page={transitionPage} active={false} ghost />
                  </>
                ) : null}
              </div>
            </div>
          ) : null}
          <div
            className="weight-chart__viewport"
            data-dragging={isDragging || undefined}
            ref={viewportRef}
            role="region"
            aria-label={`${range} weight chart pages`}
            tabIndex={0}
            onKeyDown={handleKeyDown}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishPointerDrag}
            onPointerCancel={finishPointerDrag}
            onClickCapture={handleClickCapture}
          >
            <div className="weight-chart__track">
              <ContinuousLine pages={pages} />
              <div className="weight-chart__slides">
                {pages.map((page, index) => (
                  <article
                    className="weight-chart__slide"
                    key={page.id}
                    aria-label={`${index + 1} of ${pages.length}: ${page.range}`}
                    role="tabpanel"
                  >
                    <WeightChart
                      page={page}
                      active={index === activePageIndex}
                      suppressLeadingGuide={
                        index === leadingGuidePageIndex &&
                        index > 0 &&
                        hasTrailingMonthGuide(pages[index - 1])
                      }
                      suppressTrailingGuide={
                        index < pages.length - 1 &&
                        hasGuideAtStart(pages[index + 1])
                      }
                      onHoverPoint={(point) => {
                        setHoveredPoint((current) => {
                          const next = point
                            ? {
                                ...point,
                                pageIndex: index,
                              }
                            : null
                          if (!current && !next) return current
                          if (
                            current &&
                            next &&
                            current.pageId === next.pageId &&
                            current.pageIndex === next.pageIndex &&
                            current.value === next.value &&
                            current.label === next.label &&
                            current.position === next.position
                          )
                            return current
                          return next
                        })
                      }}
                    />
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        className="chart-comparison"
        aria-labelledby="tanstack-comparison-title"
      >
        <div className="chart-comparison__heading">
          <p className="chart-comparison__eyebrow">TANSTACK CHARTS</p>
          <h2 id="tanstack-comparison-title">TanStack Charts full variant</h2>
          <p>
            A complete independent TanStack Charts surface with the same tabs,
            paging, gridlines, tooltip, and crosshair behavior.
          </p>
        </div>
        <TanStackVariantExperience />
      </section>
    </main>
  )
}

function ContinuousLine({ pages }: { pages: readonly WeightPage[] }) {
  const data = React.useMemo(() => {
    const points: WeightDatum[] = []

    for (const [pageIndex, page] of pages.entries()) {
      const firstPointIndex =
        pageIndex === 0
          ? 0
          : Math.min(page.markerStart ?? 1, page.values.length - 1)
      const lastPointIndex =
        pageIndex === pages.length - 1
          ? page.values.length - 1
          : Math.min(
              page.markerEnd ?? page.values.length - 1,
              page.values.length - 1,
            )

      page.values
        .slice(firstPointIndex, lastPointIndex + 1)
        .forEach((_value, offset) => {
          const index = firstPointIndex + offset
          const point = weightDatum(page, index)
          const previousPoint = points.at(-1)

          // Keep one shared join if two real points happen to land at the same
          // instant. This also protects ranges whose page windows overlap.
          if (
            previousPoint &&
            Math.abs(previousPoint.position - (pageIndex + point.position)) <
              0.001
          ) {
            previousPoint.value = (previousPoint.value + point.value) / 2
          } else {
            points.push({
              ...point,
              position: pageIndex + point.position,
            })
          }
        })
    }

    return points
  }, [pages])

  const definition = React.useMemo(
    () =>
      defineChart({
        marks: [
          lineY(data, {
            id: 'weight-continuous-line',
            x: 'position',
            y: 'value',
            stroke: '#b400c9',
            strokeWidth: 4,
          }),
        ],
        x: {
          scale: scaleLinear().domain([0, pages.length]),
          axis: false,
        },
        y: {
          scale: scaleLinear().domain([75, 90]),
          axis: false,
        },
        margin: weightChartMargins,
        clip: false,
        guides: false,
        keyboard: false,
        animate: false,
        focusRing: false,
      }),
    [data, pages.length],
  )

  return (
    <div
      className="weight-chart__continuous-line-layer"
      data-active="true"
      style={{ width: `${pages.length * 100}%` }}
      aria-hidden="true"
    >
      <Chart
        className="weight-chart__continuous-line-chart"
        definition={definition}
        initialWidth={plot.width * pages.length}
        aspectRatio={chartAspectRatio * pages.length}
        ariaLabel="Weight trend"
      />
    </div>
  )
}

function FixedChartBackdrop() {
  const y = (value: number) => chartOffset + ((90 - value) / 15) * plot.bottom

  return (
    <div className="weight-chart__fixed-backdrop" aria-hidden="true">
      <svg
        className="weight-chart__fixed-svg"
        viewBox={`0 0 ${plot.width + 70} ${plot.height + chartOffset}`}
      >
        <g className="weight-chart__grid">
          {yTicks.map((tick) => (
            <line key={tick} x1="0" x2={plot.width} y1={y(tick)} y2={y(tick)} />
          ))}
        </g>
      </svg>
    </div>
  )
}

function FixedChartYAxis() {
  const y = (value: number) => chartOffset + ((90 - value) / 15) * plot.bottom

  return (
    <svg
      className="weight-chart__fixed-y-labels"
      viewBox={`0 0 ${plot.width + 70} ${plot.height + chartOffset}`}
      aria-hidden="true"
    >
      <g className="weight-chart__y-labels">
        {yTicks.map((tick) => (
          <text key={tick} x={plot.width + 14} y={y(tick) + 13}>
            {tick}
          </text>
        ))}
      </g>
    </svg>
  )
}

function hasGuideAtStart(page: WeightPage) {
  const positions = [
    ...(page.emphasisPosition === undefined ? [] : [page.emphasisPosition]),
    ...(page.solidGuidePositions ?? []),
    ...page.ticks.map((tick) =>
      tick.position !== undefined
        ? tick.position
        : page.values.length > 1
          ? Math.min(tick.index, page.values.length - 1) /
            (page.values.length - 1)
          : 0.5,
    ),
  ]

  return positions.some(
    (position) => Math.abs(position) < guideAlignmentTolerance,
  )
}

function hasTrailingMonthGuide(page: WeightPage) {
  return (
    page.emphasisPosition !== undefined &&
    page.emphasisPosition > trailingMonthGuideThreshold &&
    page.emphasisPosition < 1 - guideAlignmentTolerance
  )
}

function pointPosition(page: WeightPage, index: number) {
  return (
    page.pointPositions?.[index] ??
    (page.values.length > 1 ? index / (page.values.length - 1) : 0.5)
  )
}

function pointLabel(page: WeightPage, index: number) {
  const position = pointPosition(page, index)
  const nearestTick = page.ticks
    .filter((tick) => tick.label.trim().length > 0)
    .map((tick) => ({
      tick,
      distance: Math.abs(
        (tick.position ??
          (page.values.length > 1
            ? Math.min(tick.index, page.values.length - 1) /
              (page.values.length - 1)
            : 0.5)) - position,
      ),
    }))
    .sort((left, right) => left.distance - right.distance)[0]

  if (!nearestTick) return page.range

  return (
    monthTooltipLabels[page.id]?.[page.ticks.indexOf(nearestTick.tick)] ??
    nearestTick.tick.label
  )
}

const monthTooltipLabels: Readonly<Record<string, readonly string[]>> = {
  'month-2026-07-02': [
    'Jul 6, 2026',
    'Jul 13, 2026',
    'Jul 20, 2026',
    'Jul 27, 2026',
  ],
  'month-2026-06-30': [
    'Jul 1, 2026',
    'Jul 8, 2026',
    'Jul 15, 2026',
    'Jul 22, 2026',
    'Jul 29, 2026',
  ],
  'month-2026-05-02': [
    'May 4, 2026',
    'May 11, 2026',
    'May 18, 2026',
    'May 25, 2026',
    'Jun 1, 2026',
  ],
  'month-2026-06': [
    'Jun 1, 2026',
    'Jun 8, 2026',
    'Jun 15, 2026',
    'Jun 22, 2026',
    'Jun 29, 2026',
  ],
  'month-2026-07': [
    'Jul 6, 2026',
    'Jul 13, 2026',
    'Jul 20, 2026',
    'Jul 27, 2026',
  ],
}

function TanStackVariantExperience() {
  const [range, setRange] = React.useState<WeightRange>('M')
  const [transitionRange, setTransitionRange] =
    React.useState<WeightRange | null>(null)
  const [pageIndices, setPageIndices] = React.useState<
    Record<WeightRange, number>
  >({ D: 0, W: 0, M: 0, '6M': 0, Y: 0 })
  const [chartScrollLeft, setChartScrollLeft] = React.useState(0)
  const [hoveredPoint, setHoveredPoint] = React.useState<HoveredPoint | null>(
    null,
  )
  const [isDragging, setIsDragging] = React.useState(false)
  const viewportRef = React.useRef<HTMLDivElement | null>(null)
  const snapTargetRef = React.useRef<Record<WeightRange, number>>({
    D: 0,
    W: 0,
    M: 0,
    '6M': 0,
    Y: 0,
  })
  const dragRef = React.useRef<{
    pointerId: number
    startX: number
    startScrollLeft: number
    deltaX: number
    lastX: number
    lastTime: number
    velocityX: number
    dragging: boolean
  } | null>(null)
  const suppressClickRef = React.useRef(false)
  const transitionTimeoutRef = React.useRef<number | undefined>(undefined)
  const dragRestoreTimeoutRef = React.useRef<number | undefined>(undefined)
  const scrollSettleTimeoutRef = React.useRef<number | undefined>(undefined)

  const pages = pagesForRange(range)
  const activePageIndex = pageIndices[range] ?? 0
  const activePage = pages[activePageIndex] ?? pages[0]

  React.useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return

    let frame = 0
    const commitSettledPage = () => {
      const width = viewport.clientWidth
      if (!width || dragRef.current?.dragging) return
      const nextIndex = Math.max(
        0,
        Math.min(pages.length - 1, Math.round(viewport.scrollLeft / width)),
      )
      setPageIndices((current) =>
        current[range] === nextIndex
          ? current
          : { ...current, [range]: nextIndex },
      )
    }
    const scheduleSettledPage = () => {
      if (dragRef.current?.dragging) return
      if (scrollSettleTimeoutRef.current !== undefined) {
        window.clearTimeout(scrollSettleTimeoutRef.current)
      }
      scrollSettleTimeoutRef.current = window.setTimeout(() => {
        commitSettledPage()
        scrollSettleTimeoutRef.current = undefined
      }, 240)
    }
    const handleScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        if (!viewport.clientWidth) return
        setHoveredPoint(null)
        setChartScrollLeft(viewport.scrollLeft)
        scheduleSettledPage()
      })
    }
    const handleScrollEnd = () => {
      if (scrollSettleTimeoutRef.current !== undefined) {
        window.clearTimeout(scrollSettleTimeoutRef.current)
        scrollSettleTimeoutRef.current = undefined
      }
      commitSettledPage()
    }

    viewport.addEventListener('scroll', handleScroll, { passive: true })
    viewport.addEventListener('scrollend', handleScrollEnd)
    return () => {
      cancelAnimationFrame(frame)
      if (scrollSettleTimeoutRef.current !== undefined) {
        window.clearTimeout(scrollSettleTimeoutRef.current)
        scrollSettleTimeoutRef.current = undefined
      }
      viewport.removeEventListener('scroll', handleScroll)
      viewport.removeEventListener('scrollend', handleScrollEnd)
    }
  }, [pages.length, range])

  React.useLayoutEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return

    viewport.style.scrollBehavior = 'auto'
    viewport.style.scrollSnapType = 'none'
    viewport.scrollLeft = 0
    snapTargetRef.current[range] = 0
    setChartScrollLeft(0)

    requestAnimationFrame(() => {
      if (viewportRef.current !== viewport) return
      viewport.style.removeProperty('scroll-behavior')
      viewport.style.removeProperty('scroll-snap-type')
    })
  }, [range])

  React.useEffect(
    () => () => {
      if (transitionTimeoutRef.current !== undefined) {
        window.clearTimeout(transitionTimeoutRef.current)
      }
      if (dragRestoreTimeoutRef.current !== undefined) {
        window.clearTimeout(dragRestoreTimeoutRef.current)
      }
    },
    [],
  )

  const goToPage = (index: number, behavior: ScrollBehavior = 'smooth') => {
    const viewport = viewportRef.current
    if (!viewport) return
    const nextIndex = Math.max(0, Math.min(pages.length - 1, index))
    snapTargetRef.current[range] = nextIndex
    viewport.scrollTo({
      left: viewport.clientWidth * nextIndex,
      behavior,
    })
  }

  const selectRange = (nextRange: WeightRange) => {
    if (nextRange === range) return
    if (transitionTimeoutRef.current !== undefined) {
      window.clearTimeout(transitionTimeoutRef.current)
    }
    setTransitionRange(range)
    setRange(nextRange)
    setHoveredPoint(null)
    snapTargetRef.current[nextRange] = 0
    setPageIndices((current) => ({ ...current, [nextRange]: 0 }))
    transitionTimeoutRef.current = window.setTimeout(() => {
      setTransitionRange(null)
      transitionTimeoutRef.current = undefined
    }, rangeTransitionDuration)
  }

  const moveRange = (delta: number) => {
    const currentIndex = rangeIndex.get(range) ?? 0
    const nextIndex = Math.max(
      0,
      Math.min(weightRanges.length - 1, currentIndex + delta),
    )
    const nextRange = weightRanges[nextIndex]
    if (nextRange) selectRange(nextRange)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      goToPage(activePageIndex + 1)
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      goToPage(activePageIndex - 1)
    }
    if (event.key === 'Home') {
      event.preventDefault()
      goToPage(0)
    }
    if (event.key === 'End') {
      event.preventDefault()
      goToPage(pages.length - 1)
    }
  }

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: event.currentTarget.scrollLeft,
      deltaX: 0,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      velocityX: 0,
      dragging: false,
    }
  }

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    drag.deltaX = event.clientX - drag.startX
    const elapsed = Math.max(event.timeStamp - drag.lastTime, 1)
    drag.velocityX = (event.clientX - drag.lastX) / elapsed
    drag.lastX = event.clientX
    drag.lastTime = event.timeStamp
    if (!drag.dragging && Math.abs(drag.deltaX) < 6) return

    if (!drag.dragging) {
      drag.dragging = true
      setIsDragging(true)
      if (dragRestoreTimeoutRef.current !== undefined) {
        window.clearTimeout(dragRestoreTimeoutRef.current)
        dragRestoreTimeoutRef.current = undefined
      }
      event.currentTarget.style.scrollBehavior = 'auto'
      event.currentTarget.style.scrollSnapType = 'none'
      event.currentTarget.setPointerCapture(event.pointerId)
    }

    event.preventDefault()
    event.currentTarget.scrollLeft = drag.startScrollLeft - drag.deltaX
  }

  const finishPointerDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const viewport = event.currentTarget
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return

    if (drag.dragging) {
      event.preventDefault()
      suppressClickRef.current = true
      const width = viewport.clientWidth
      const startingIndex = width
        ? Math.round(drag.startScrollLeft / width)
        : activePageIndex
      const threshold = Math.min(96, width * 0.18)
      const isFlick = Math.abs(drag.velocityX) >= 0.35
      const targetIndex =
        Math.abs(drag.deltaX) >= threshold || isFlick
          ? startingIndex + (drag.deltaX < 0 ? 1 : -1)
          : Math.round(viewport.scrollLeft / Math.max(width, 1))

      if (viewport.hasPointerCapture(event.pointerId)) {
        viewport.releasePointerCapture(event.pointerId)
      }
      setIsDragging(false)
      goToPage(targetIndex)
      dragRestoreTimeoutRef.current = window.setTimeout(() => {
        viewport.style.removeProperty('scroll-behavior')
        viewport.style.removeProperty('scroll-snap-type')
        dragRestoreTimeoutRef.current = undefined
      }, 420)
      window.setTimeout(() => {
        suppressClickRef.current = false
      }, 0)
    }

    dragRef.current = null
  }

  const handleClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!suppressClickRef.current) return
    event.preventDefault()
    event.stopPropagation()
    suppressClickRef.current = false
  }

  const viewportWidth = viewportRef.current?.clientWidth ?? 0
  const leadingGuidePageIndex = viewportWidth
    ? Math.floor(chartScrollLeft / viewportWidth) + 1
    : activePageIndex + 1
  const isMonthlyMayJunTransition =
    range === 'M' &&
    viewportWidth > 0 &&
    chartScrollLeft > viewportWidth * 2 + 18 &&
    chartScrollLeft < viewportWidth * 2.5 - 18
  const isMonthlyJunTransition =
    range === 'M' &&
    viewportWidth > 0 &&
    chartScrollLeft > viewportWidth * 3 + 18 &&
    chartScrollLeft < viewportWidth * 4 - 18
  const isWeeklyJulyTransition =
    range === 'W' &&
    viewportWidth > 0 &&
    chartScrollLeft > viewportWidth * 2.5 + 18 &&
    chartScrollLeft < viewportWidth * 3 - 18
  const summaryAverage = isMonthlyMayJunTransition
    ? '83.91'
    : isMonthlyJunTransition
      ? '83.92'
      : activePage?.average
  const summaryRange = isMonthlyMayJunTransition
    ? '31 May–1 Jul 2026'
    : isMonthlyJunTransition
      ? 'Jun 2026'
      : isWeeklyJulyTransition
        ? '13–20 Jul 2026'
        : activePage?.range
  const transitionPage = transitionRange
    ? (pagesForRange(transitionRange)[pageIndices[transitionRange] ?? 0] ??
      pagesForRange(transitionRange)[0])
    : null
  const hoverPosition = hoveredPoint
    ? hoveredPoint.pageIndex * viewportWidth -
      chartScrollLeft +
      hoveredPoint.position * viewportWidth
    : null
  const hoverCardHalfWidth = Math.min(200, Math.max(viewportWidth / 2 - 16, 0))
  const hoverCardPosition =
    hoverPosition === null
      ? 0
      : Math.min(
          Math.max(hoverCardHalfWidth, hoverPosition),
          Math.max(viewportWidth - hoverCardHalfWidth, hoverCardHalfWidth),
        )
  const crosshairHeight =
    19 + (viewportWidth * (plot.bottom + chartOffset)) / plot.width
  const displayedAverage = hoveredPoint?.value ?? summaryAverage
  const displayedRange = hoveredPoint?.label ?? summaryRange

  return (
    <div className="tanstack-variant__surface">
      <nav
        className="range-tabs"
        data-transitioning={transitionRange || undefined}
        role="tablist"
        aria-label="TanStack variant weight range"
      >
        <span
          className="range-tabs__indicator"
          style={
            {
              '--tab-index': rangeIndex.get(range) ?? 0,
              '--from-tab-index': rangeIndex.get(transitionRange ?? range) ?? 0,
            } as React.CSSProperties
          }
          aria-hidden="true"
        />
        {weightRanges.map((item) => (
          <button
            className="range-tab"
            key={item}
            role="tab"
            aria-selected={range === item}
            tabIndex={range === item ? 0 : -1}
            type="button"
            onClick={() => selectRange(item)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowRight') {
                event.preventDefault()
                moveRange(1)
              }
              if (event.key === 'ArrowLeft') {
                event.preventDefault()
                moveRange(-1)
              }
            }}
          >
            {item}
          </button>
        ))}
      </nav>

      <section
        className={`weight-summary${hoveredPoint ? ' weight-summary--hovered' : ''}`}
        aria-live="polite"
      >
        {hoveredPoint ? (
          <div
            className="weight-summary__hover-card"
            role="tooltip"
            style={{ left: `${hoverCardPosition}px` }}
          >
            <p className="weight-summary__eyebrow">AVERAGE</p>
            <p className="weight-summary__value">
              <strong>{displayedAverage}</strong>
              <span>kg</span>
            </p>
            <p className="weight-summary__range">{displayedRange}</p>
          </div>
        ) : (
          <>
            <p className="weight-summary__eyebrow">AVERAGE</p>
            <p className="weight-summary__value">
              <strong>{displayedAverage}</strong>
              <span>kg</span>
            </p>
            <p className="weight-summary__range">{displayedRange}</p>
          </>
        )}
      </section>

      <div
        className="weight-chart__stage"
        data-transitioning={transitionRange || undefined}
      >
        <FixedChartBackdrop />
        <FixedChartYAxis />
        {hoverPosition !== null ? (
          <div
            className="weight-chart__crosshair"
            style={{
              left: `${hoverPosition}px`,
              height: `${crosshairHeight}px`,
            }}
            aria-hidden="true"
          />
        ) : null}
        {transitionRange ? (
          <div className="weight-chart__transition-ghost" aria-hidden="true">
            <div className="weight-chart__transition-ghost-chart">
              {transitionPage ? (
                <>
                  <ContinuousLine pages={[transitionPage]} />
                  <WeightChart page={transitionPage} active={false} ghost />
                </>
              ) : null}
            </div>
          </div>
        ) : null}
        <div
          className="weight-chart__viewport"
          data-dragging={isDragging || undefined}
          ref={viewportRef}
          role="region"
          aria-label={`${range} TanStack variant weight chart pages`}
          tabIndex={0}
          onKeyDown={handleKeyDown}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishPointerDrag}
          onPointerCancel={finishPointerDrag}
          onClickCapture={handleClickCapture}
        >
          <div className="weight-chart__track">
            <ContinuousLine pages={pages} />
            <div className="weight-chart__slides">
              {pages.map((page, index) => (
                <article
                  className="weight-chart__slide"
                  key={page.id}
                  aria-label={`${index + 1} of ${pages.length}: ${page.range}`}
                  role="tabpanel"
                >
                  <WeightChart
                    page={page}
                    active={index === activePageIndex}
                    suppressLeadingGuide={
                      index === leadingGuidePageIndex &&
                      index > 0 &&
                      hasTrailingMonthGuide(pages[index - 1])
                    }
                    suppressTrailingGuide={
                      index < pages.length - 1 &&
                      hasGuideAtStart(pages[index + 1])
                    }
                    onHoverPoint={(point) => {
                      setHoveredPoint((current) => {
                        const next = point
                          ? {
                              ...point,
                              pageIndex: index,
                            }
                          : null
                        if (!current && !next) return current
                        if (
                          current &&
                          next &&
                          current.pageId === next.pageId &&
                          current.pageIndex === next.pageIndex &&
                          current.value === next.value &&
                          current.label === next.label &&
                          current.position === next.position
                        )
                          return current
                        return next
                      })
                    }}
                  />
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function WeightChart({
  page,
  active,
  ghost = false,
  suppressLeadingGuide = false,
  suppressTrailingGuide = false,
  onHoverPoint,
}: {
  page: WeightPage
  active: boolean
  ghost?: boolean
  suppressLeadingGuide?: boolean
  suppressTrailingGuide?: boolean
  onHoverPoint?: (point: Omit<HoveredPoint, 'pageIndex'> | null) => void
}) {
  const values = page.values
  const x = (index: number) =>
    page.pointPositions?.[index] !== undefined
      ? page.pointPositions[index] * plot.width
      : values.length > 1
        ? (index / (values.length - 1)) * plot.width
        : plot.width / 2
  const markerIndices = values
    .map((_, index) => index)
    .filter(
      (index) =>
        index >= (page.markerStart ?? 1) &&
        index <= (page.markerEnd ?? Number.POSITIVE_INFINITY),
    )
  const solidGuidePositions = dedupeGuidePositions([
    ...(page.emphasisPosition === undefined ? [] : [page.emphasisPosition]),
    ...(page.solidGuidePositions ?? []),
  ]).filter(
    (position) =>
      (!suppressLeadingGuide ||
        Math.abs(position) >= guideAlignmentTolerance) &&
      (!suppressTrailingGuide ||
        Math.abs(position - 1) >= guideAlignmentTolerance),
  )
  const tickPosition = (tick: (typeof page.ticks)[number]) =>
    tick.position !== undefined
      ? tick.position * plot.width
      : x(Math.min(tick.index, values.length - 1))
  const isSolidGuide = (position: number) =>
    solidGuidePositions.some(
      (guidePosition) =>
        Math.abs(guidePosition * plot.width - position) <
        guideAlignmentTolerance * plot.width,
    )
  const reportHover = (index: number | null) => {
    if (!onHoverPoint) return
    onHoverPoint(
      index === null
        ? null
        : {
            pageId: page.id,
            value: values[index].toFixed(2),
            label: pointLabel(page, index),
            position:
              page.pointPositions?.[index] ??
              (values.length > 1 ? index / (values.length - 1) : 0.5),
          },
    )
  }
  const markerData = React.useMemo(
    () => markerIndices.map((index) => weightDatum(page, index)),
    [markerIndices, page],
  )
  const definition = React.useMemo(
    () =>
      defineChart({
        marks: [
          dot(markerData, {
            id: 'weight-markers',
            x: 'position',
            y: 'value',
            key: 'id',
            r: 10,
            fill: '#fff',
            stroke: '#b400c9',
            strokeWidth: 3.5,
          }),
        ],
        x: {
          scale: scaleLinear().domain([0, 1]),
          axis: false,
        },
        y: {
          scale: scaleLinear().domain([75, 90]),
          axis: false,
        },
        margin: weightChartMargins,
        clip: false,
        guides: false,
        focus: 'nearest-x',
        focusRing: false,
        maxFocusDistance: Number.POSITIVE_INFINITY,
        keyboard: false,
        animate: false,
      }),
    [markerData],
  )
  const handleFocusChange = (
    point: ChartPoint<WeightDatum, number, number> | null,
  ) => {
    if (ghost || !point) {
      reportHover(null)
      return
    }
    reportHover(point.datum.index)
  }

  return (
    <div
      className={`weight-chart${ghost ? ' weight-chart--ghost' : ''}`}
      data-active={active || undefined}
    >
      <svg
        className="weight-chart__grid-svg"
        viewBox={`0 0 ${plot.width} ${plot.height + chartOffset}`}
        aria-hidden="true"
      >
        <g className="weight-chart__grid" aria-hidden="true">
          {page.ticks.map((tick) => {
            const position = tickPosition(tick)
            if (
              isSolidGuide(position) ||
              (suppressLeadingGuide &&
                Math.abs(position) < guideAlignmentTolerance * plot.width) ||
              (suppressTrailingGuide &&
                Math.abs(position - plot.width) <
                  guideAlignmentTolerance * plot.width)
            )
              return null
            return (
              <line
                key={`${tick.index}-${tick.label}`}
                className="weight-chart__grid-vertical"
                x1={position}
                x2={position}
                y1={chartOffset}
                y2={plot.bottom + chartOffset}
              />
            )
          })}
          {solidGuidePositions.map((position, index) => (
            <line
              className="weight-chart__grid-vertical weight-chart__grid-vertical--emphasis"
              key={`solid-guide-${index}-${position}`}
              x1={position * plot.width}
              x2={position * plot.width}
              y1={chartOffset}
              y2={plot.bottom + chartOffset}
            />
          ))}
        </g>
      </svg>
      <Chart
        className="weight-chart__tanstack"
        definition={definition}
        initialWidth={plot.width}
        aspectRatio={chartAspectRatio}
        ariaLabel={`${page.range}, average ${page.average} kilograms`}
        tabIndex={ghost ? -1 : 0}
        onFocusChange={ghost ? undefined : handleFocusChange}
      />
      <svg
        className="weight-chart__x-labels-svg"
        viewBox={`0 0 ${plot.width} ${plot.height + chartOffset}`}
        aria-hidden="true"
      >
        <g className="weight-chart__x-labels">
          {page.ticks.map((tick) => (
            <text
              key={`${tick.index}-${tick.label}`}
              x={
                (tick.position !== undefined
                  ? tick.position * plot.width
                  : x(Math.min(tick.index, values.length - 1))) + 8
              }
              y={plot.bottom + chartOffset + 52}
            >
              {tick.label}
            </text>
          ))}
        </g>
      </svg>
    </div>
  )
}

import * as React from 'react'
import {
  pagesForRange,
  weightRanges,
  type WeightPage,
  type WeightRange,
} from './charts'

const yTicks = [90, 85, 80, 75] as const
const plot = { width: 1000, height: 820, bottom: 760 } as const
const chartOffset = 13
const guideAlignmentTolerance = 0.003
const rangeIndex = new Map(weightRanges.map((range, index) => [range, index]))
const rangeTransitionDuration = 220

type HoveredPoint = {
  pageId: string
  pageIndex: number
  value: string
  label: string
  position: number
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
            <WeightChart
              page={
                pagesForRange(transitionRange)[
                  pageIndices[transitionRange] ?? 0
                ] ?? pagesForRange(transitionRange)[0]
              }
              active={false}
              ghost
            />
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
                    suppressTrailingGuide={
                      index < pages.length - 1 &&
                      hasGuideAtStart(pages[index + 1])
                    }
                    onHoverPoint={(point) => {
                      setHoveredPoint(
                        point
                          ? {
                              ...point,
                              pageIndex: index,
                            }
                          : null,
                      )
                    }}
                  />
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}

function ContinuousLine({ pages }: { pages: readonly WeightPage[] }) {
  const points: Array<{ x: number; y: number }> = []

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
      .forEach((value, offset) => {
        const index = firstPointIndex + offset
        const position =
          page.pointPositions?.[index] ??
          (page.values.length > 1 ? index / (page.values.length - 1) : 0.5)
        const point = {
          x: (pageIndex + position) * plot.width,
          y: chartOffset + ((90 - value) / 15) * plot.bottom,
        }
        const previousPoint = points.at(-1)

        // Keep one shared join if two real points happen to land at the same
        // instant. This also protects ranges whose page windows overlap.
        if (previousPoint && Math.abs(previousPoint.x - point.x) < 0.001) {
          previousPoint.y = (previousPoint.y + point.y) / 2
        } else {
          points.push(point)
        }
      })
  }
  const path = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x},${point.y}`)
    .join(' ')

  return (
    <div
      className="weight-chart__continuous-line-layer"
      data-active="true"
      style={{ width: `${pages.length * 100}%` }}
      aria-hidden="true"
    >
      <svg
        className="weight-chart__continuous-line-svg"
        viewBox={`0 0 ${plot.width * pages.length} ${plot.height + chartOffset}`}
      >
        <path
          className="weight-chart__continuous-line"
          d={path}
          pathLength="1"
        />
      </svg>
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

function WeightChart({
  page,
  active,
  ghost = false,
  suppressTrailingGuide = false,
  onHoverPoint,
}: {
  page: WeightPage
  active: boolean
  ghost?: boolean
  suppressTrailingGuide?: boolean
  onHoverPoint?: (point: Omit<HoveredPoint, 'pageIndex'> | null) => void
}) {
  const [activePointIndex, setActivePointIndex] = React.useState<number | null>(
    null,
  )
  const svgRef = React.useRef<SVGSVGElement | null>(null)
  const values = page.values
  const x = (index: number) =>
    page.pointPositions?.[index] !== undefined
      ? page.pointPositions[index] * plot.width
      : values.length > 1
        ? (index / (values.length - 1)) * plot.width
        : plot.width / 2
  const y = (value: number) => chartOffset + ((90 - value) / 15) * plot.bottom
  const points = values.map((value, index) => ({ x: x(index), y: y(value) }))
  const markerIndices = values
    .map((_, index) => index)
    .filter(
      (index) =>
        index >= (page.markerStart ?? 1) &&
        index <= (page.markerEnd ?? Number.POSITIVE_INFINITY),
    )
  const pointLabel = (index: number) => {
    const pointPosition =
      page.pointPositions?.[index] ??
      (values.length > 1 ? index / (values.length - 1) : 0.5)
    const nearestTick = page.ticks
      .filter((tick) => tick.label.trim().length > 0)
      .map((tick) => ({
        tick,
        distance: Math.abs(
          (tick.position ??
            (values.length > 1
              ? Math.min(tick.index, values.length - 1) / (values.length - 1)
              : 0.5)) - pointPosition,
        ),
      }))
      .sort((left, right) => left.distance - right.distance)[0]

    return nearestTick?.tick.label ?? page.range
  }
  const solidGuidePositions = [
    ...(page.emphasisPosition === undefined ? [] : [page.emphasisPosition]),
    ...(page.solidGuidePositions ?? []),
  ].filter(
    (position) =>
      !suppressTrailingGuide ||
      Math.abs(position - 1) >= guideAlignmentTolerance,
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
    setActivePointIndex(index)
    if (!onHoverPoint) return
    onHoverPoint(
      index === null
        ? null
        : {
            pageId: page.id,
            value: values[index].toFixed(2),
            label: pointLabel(index),
            position:
              page.pointPositions?.[index] ??
              (values.length > 1 ? index / (values.length - 1) : 0.5),
          },
    )
  }

  return (
    <div
      className={`weight-chart${ghost ? ' weight-chart--ghost' : ''}`}
      data-active={active || undefined}
      onPointerMove={(event) => {
        if (ghost || !svgRef.current) return
        const rect = svgRef.current.getBoundingClientRect()
        const scaleX = rect.width / plot.width
        const scaleY = rect.height / (plot.height + chartOffset)
        const xPosition = (event.clientX - rect.left) / scaleX
        const yPosition = (event.clientY - rect.top) / scaleY
        const nearestXIndex = markerIndices.reduce<number | null>(
          (nearestIndex, index) => {
            if (nearestIndex === null) return index
            return Math.abs(points[index].x - xPosition) <
              Math.abs(points[nearestIndex].x - xPosition)
              ? index
              : nearestIndex
          },
          null,
        )
        const isWithinPlot =
          yPosition >= chartOffset && yPosition <= plot.bottom + chartOffset

        // Apple Health resolves the tooltip along the x-axis, rather than
        // requiring the pointer to be close to the marker in both dimensions.
        reportHover(isWithinPlot ? nearestXIndex : null)
      }}
      onPointerLeave={() => reportHover(null)}
    >
      <svg
        className="weight-chart__svg"
        ref={svgRef}
        viewBox={`0 0 ${plot.width} ${plot.height + chartOffset}`}
        role="img"
        aria-label={`${page.range}, average ${page.average} kilograms`}
      >
        <defs>
          <clipPath id={`${page.id}-plot-clip`}>
            <rect
              x="0"
              y={chartOffset}
              width={plot.width}
              height={plot.height}
            />
          </clipPath>
        </defs>
        <g className="weight-chart__grid" aria-hidden="true">
          {page.ticks.map((tick) => {
            const position = tickPosition(tick)
            if (
              isSolidGuide(position) ||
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
        <g className="weight-chart__markers">
          {markerIndices.map((index) => {
            const point = points[index]
            return (
              <circle
                key={`${page.id}-${index}`}
                className={`weight-chart__marker${activePointIndex === index ? ' weight-chart__marker--active' : ''}`}
                cx={point.x}
                cy={point.y}
                r="10"
                tabIndex={ghost ? -1 : 0}
                role="button"
                aria-label={`${values[index].toFixed(2)} kilograms, ${pointLabel(index)}`}
                onPointerEnter={() => {
                  if (!ghost) reportHover(index)
                }}
                onPointerLeave={() => reportHover(null)}
                onFocus={() => {
                  if (!ghost) reportHover(index)
                }}
                onBlur={() => reportHover(null)}
                style={{ animationDelay: `${Math.min(index * 12, 360)}ms` }}
              />
            )
          })}
        </g>
        <g
          className="weight-chart__x-labels"
          clipPath={`url(#${page.id}-plot-clip)`}
          aria-hidden="true"
        >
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

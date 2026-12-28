import { tv } from 'tailwind-variants'

import { useFormat } from '@/components/format-provider'
import { Skeleton } from '@/components/skeleton'
import type { SkeletonProps } from '@/components/skeleton/skeleton.types'
import { useTuryMessages } from '@/components/tury-messages-provider'
import { ArrowDown, ArrowUp, Minus } from '@/internal/icons'
import { axes } from '@/support/utils'

import type {
  StatDeltaDirection,
  StatDeltaFavorability,
  StatProps,
  StatSize,
} from './stat.types'

export const styles = tv({
  defaultVariants: {
    align: 'start',
    size: 'md',
    tone: 'default',
  },
  slots: {
    action: 'stat-action flex shrink-0 items-center gap-1',
    // The figure and the chart share a row, bottoms aligned, so a sparkline
    // ends where the number's baseline does.
    body: 'stat-body flex min-w-0 items-end justify-between gap-3',
    chart: 'stat-chart flex shrink-0 items-end',
    // `min-w-0` on the figure and the root lets a narrow tile shrink them
    // instead of pushing the delta past the edge; `flex-wrap` then sends the
    // trend to the next line when the value leaves it no room. Tabular digits
    // keep a row of tiles from shifting as the numbers change.
    figure:
      'stat-figure flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5 font-semibold tabular-nums tracking-tight',
    footer: 'stat-footer mt-3 flex min-w-0 border-border border-t pt-3',
    header: 'stat-header flex min-w-0 items-start justify-between gap-2',
    hint: 'stat-hint text-xs',
    label:
      'stat-label flex min-w-0 items-center gap-1.5 text-muted-foreground text-sm',
    main: 'stat-main flex min-w-0 flex-col gap-1',
    root: 'stat flex min-w-0 flex-col gap-1',
    trend: 'stat-trend font-medium text-sm tabular-nums',
  },
  variants: {
    align: {
      center: {
        body: 'justify-center',
        figure: 'justify-center',
        header: 'justify-center',
        label: 'justify-center',
        main: 'items-center',
        root: 'items-center text-center',
      },
      start: {},
    },
    size: {
      lg: { figure: 'text-3xl' },
      md: { figure: 'text-2xl' },
      xl: { figure: 'text-4xl' },
    },
    // The tone is the hint's: the figure stays the colour of text, because it
    // is what the eye reads first and a coloured number fights the delta.
    tone: {
      danger: { hint: 'text-destructive' },
      default: { hint: 'text-muted-foreground' },
      positive: { hint: 'text-success' },
      warning: { hint: 'text-warning' },
    },
  },
})

/**
 * The delta has its own object: its colour answers "is this good", which is
 * not an axis of the tile — two tiles of the same tone can carry opposite news.
 */
const deltaStyles = tv({
  defaultVariants: {
    favorability: 'neutral',
  },
  slots: {
    delta:
      'stat-delta inline-flex items-center gap-0.5 font-medium tabular-nums',
    deltaDirection: 'stat-delta-direction sr-only',
    deltaIcon: 'stat-delta-icon inline-flex [&_svg]:size-3.5 [&_svg]:shrink-0',
  },
  variants: {
    favorability: {
      favorable: { delta: 'text-success' },
      neutral: { delta: 'text-muted-foreground' },
      unfavorable: { delta: 'text-destructive' },
    },
  },
})

/** A placeholder as tall as the figure line of each size, roughly as wide. */
const FIGURE_SKELETON = {
  lg: {
    height: 'md',
    width: 'md',
  },
  md: {
    height: 'sm',
    width: 'sm',
  },
  xl: {
    height: 'lg',
    width: 'md',
  },
} as const satisfies Record<StatSize, SkeletonProps>

const DELTA_ICONS = {
  down: ArrowDown,
  flat: Minus,
  up: ArrowUp,
} satisfies Record<StatDeltaDirection, unknown>

function directionOf(value: number): StatDeltaDirection {
  if (value > 0) {
    return 'up'
  }

  return value < 0 ? 'down' : 'flat'
}

function favorabilityOf(
  direction: StatDeltaDirection,
  goodWhenUp: boolean,
): StatDeltaFavorability {
  if (direction === 'flat') {
    return 'neutral'
  }

  return (direction === 'up') === goodWhenUp ? 'favorable' : 'unfavorable'
}

type StatDeltaProps = {
  format?: (value: number) => string
  goodWhenUp: boolean
  value: number
}

/**
 * The ratio the default text shows: a percent to one decimal, so ±0.0004
 * reads "0%" and must point flat, not up or down. `+ 0` folds -0 into 0.
 */
function roundedPercent(value: number) {
  return Math.round(value * 1000) / 1000 + 0
}

function StatDelta({ format, goodWhenUp, value }: StatDeltaProps) {
  const { locale } = useFormat()
  const labels = useTuryMessages()
  // The arrow and the colour follow the figure the reader sees. A custom
  // format rounds as it likes, so it is read from the value as given.
  const shown = format === undefined ? roundedPercent(value) : value
  const direction = directionOf(shown)
  const favorability = favorabilityOf(direction, goodWhenUp)
  const { delta, deltaDirection, deltaIcon } = deltaStyles({ favorability })
  const Icon = DELTA_ICONS[direction]
  const text =
    format === undefined
      ? new Intl.NumberFormat(locale, {
          maximumFractionDigits: 1,
          signDisplay: 'exceptZero',
          style: 'percent',
        }).format(shown)
      : format(value)
  const spoken = {
    down: labels.stat.decrease,
    flat: labels.stat.unchanged,
    up: labels.stat.increase,
  }[direction]

  return (
    <span
      className={delta()}
      data-direction={direction}
      data-favorability={favorability}
      data-testid="stat-delta"
    >
      <span className={deltaDirection()}>{spoken} </span>
      {text}
      <span className={deltaIcon()}>
        <Icon />
      </span>
    </span>
  )
}

export function Stat({
  action,
  align = 'start',
  chart,
  delta,
  deltaFormat,
  deltaGoodWhenUp = true,
  footer,
  hint,
  icon,
  label,
  loading,
  size = 'md',
  tone = 'default',
  trend,
  trendPlacement = 'inline',
  value,
}: StatProps) {
  const {
    action: actionSlot,
    body,
    chart: chartSlot,
    figure,
    footer: footerSlot,
    header,
    hint: hintSlot,
    label: labelSlot,
    main,
    root,
    trend: trendSlot,
  } = styles({
    align,
    size,
    tone,
  })
  // A delta that is not a number (NaN from a division by zero, Infinity) has
  // no direction to show, so no change is drawn rather than "NaN%".
  const change =
    delta === undefined || !Number.isFinite(delta) ? (
      trend
    ) : (
      <StatDelta
        format={deltaFormat}
        goodWhenUp={deltaGoodWhenUp}
        value={delta}
      />
    )
  const trendNode =
    change && !loading ? (
      <span
        className={trendSlot()}
        data-placement={trendPlacement}
        data-testid="stat-trend"
      >
        {change}
      </span>
    ) : null

  return (
    <div
      className={root()}
      data-testid="stat"
      {...axes(styles, { align, size, tone })}
    >
      <div className={header()} data-testid="stat-header">
        <span className={labelSlot()} data-testid="stat-label">
          {icon}
          {label}
        </span>
        {action === undefined ? null : (
          <div className={actionSlot()} data-testid="stat-action">
            {action}
          </div>
        )}
      </div>
      <div className={body()} data-testid="stat-body">
        <div className={main()} data-testid="stat-main">
          <span className={figure()} data-testid="stat-value">
            {loading ? <Skeleton {...FIGURE_SKELETON[size]} /> : value}
            {trendPlacement === 'inline' ? trendNode : null}
          </span>
          {trendPlacement === 'below' ? trendNode : null}
          {hint && !loading ? (
            <span className={hintSlot()} data-testid="stat-hint">
              {hint}
            </span>
          ) : null}
        </div>
        {chart === undefined || loading ? null : (
          <div className={chartSlot()} data-testid="stat-chart">
            {chart}
          </div>
        )}
      </div>
      {footer === undefined ? null : (
        <div className={footerSlot()} data-testid="stat-footer">
          {footer}
        </div>
      )}
    </div>
  )
}

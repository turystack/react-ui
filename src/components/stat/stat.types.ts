/**
 * Stat
 *
 * One number a dashboard is built around: a label, the figure, and what it is
 * doing.
 *
 * Behavior:
 * - The figure is a node, not a string, so it is the formatter that renders it
 *   — MoneyText for revenue, NumberText for a count, DurationText for a
 *   duration. This component never formats the figure, and its digits are
 *   tabular, so a row of tiles lines its numbers up
 * - The change beside the figure comes one of two ways, never both (the type
 *   refuses the pair):
 *   - `delta` is the structured path: a ratio (0.12 is +12%, the way Intl and
 *     NumberText read a percent). The arrow follows the sign and the colour
 *     follows whether the change is good — up is good unless
 *     `deltaGoodWhenUp={false}` (a cost, a churn rate), which flips only the
 *     colour, never the arrow. Zero is neutral, with a flat mark — and zero
 *     is what the reader sees: the default text rounds to one decimal of a
 *     percent, and the arrow and colour follow that rounded figure, so
 *     ±0.0004 reads "0%" and points flat. A delta that is not finite (NaN,
 *     Infinity) draws no change at all.
 *     `deltaFormat` replaces the default text (a signed percent in the
 *     FormatProvider's locale), and the direction then follows the value as
 *     given; the direction is also announced in words, so a
 *     format that drops the sign still reads as up or down
 *   - `trend` is the pre-formatted path: pass a coloured NumberText and it
 *     reads as up or down without a second colour vocabulary
 * - `trendPlacement` puts the change on the figure's line (`inline`, default)
 *   or on its own line under it (`below`), for a tile too narrow for both.
 *   Inline, the row wraps rather than clips: when the value leaves no room the
 *   change drops to the next line instead of running past the tile
 * - `tone` colours the hint: `positive`, `warning`, `danger`, or the muted
 *   `default`. The figure stays the colour of text — it is what the eye reads
 *   first, and a coloured number competes with the delta
 * - `size` sets the figure: `md` (default), `lg`, `xl`
 * - `action` sits in the top-right corner, beside the label; `chart` is a slot
 *   on the right of the figure for a sparkline the caller renders; `footer` is
 *   a bordered area under everything ("View details")
 * - The root takes `min-w-0`, so inside a grid or flex cell it shrinks with the
 *   cell instead of forcing it wider than the track
 * - `loading` renders skeletons the size of the content that is coming — the
 *   figure's placeholder grows with `size` — so the card does not resize when
 *   the number lands; the change, hint and chart wait for it, while the
 *   label, action and footer stay
 *
 * Implementation:
 * - <Stat label="Revenue" value={<MoneyText value={cents} />} delta={0.12} />
 * - <Stat label="Costs" value={…} delta={0.08} deltaGoodWhenUp={false} />
 * - <Stat label="Revenue" value={…} trend={<NumberText colored signDisplay="always" value={0.12} variant="percent" />} />
 * - <Stat label="Revenue" trendPlacement="below" value={…} delta={…} />
 * - <Stat label="Overdue" tone="danger" hint="3 past due" size="lg" action={<Button …/>} footer={<Button …/>} chart={<Sparkline …/>} value={…} />
 * - Root publishes `data-align`, `data-size` and `data-tone`; the delta
 *   publishes `data-direction` (up · down · flat) and `data-favorability`
 *   (favorable · unfavorable · neutral) for a theme to reach
 * - The chart is a slot rather than data so this component never depends on a
 *   chart library
 *
 * Dependencies: Skeleton, FormatProvider (locale for the default delta text),
 * TuryMessagesProvider (`stat` group), @turystack/react-icons (ArrowUp,
 * ArrowDown, Minus)
 */

export type StatAlign = 'start' | 'center'

export type StatTrendPlacement = 'inline' | 'below'

/** What the hint's colour says about the figure. */
export type StatTone = 'default' | 'positive' | 'warning' | 'danger'

/** How large the figure is. */
export type StatSize = 'md' | 'lg' | 'xl'

/** Which way the delta points; `flat` is a change of zero. */
export type StatDeltaDirection = 'up' | 'down' | 'flat'

/** Whether the delta is good news; `neutral` is a change of zero. */
export type StatDeltaFavorability = 'favorable' | 'unfavorable' | 'neutral'

type StatBaseProps = {
  action?: React.ReactNode // top-right corner, beside the label
  align?: StatAlign // where the content sits; default start
  chart?: React.ReactNode // slot right of the figure, e.g. a sparkline
  footer?: React.ReactNode // bordered area under the figure
  hint?: string // the small print under the figure: period, source, caveat
  icon?: React.ReactNode // node slot beside the label
  label: string // what the number counts (required)
  loading?: boolean // renders placeholders in the shape of the content
  size?: StatSize // figure size; default md
  tone?: StatTone // the hint's colour; default default (muted)
  trendPlacement?: StatTrendPlacement // change on the figure's line or under it; default inline
  value: React.ReactNode // the figure itself, already formatted (required)
}

/**
 * The `never`s are what keeps the two ways of showing a change apart: without
 * them TypeScript accepts any property that exists in some member of the
 * union, so a `trend` beside a `delta` would compile and render twice.
 */
export type StatTrendProps = StatBaseProps & {
  trend?: React.ReactNode // the change beside the figure, already formatted
  delta?: never
  deltaFormat?: never
  deltaGoodWhenUp?: never
}

export type StatDeltaProps = StatBaseProps & {
  delta: number // the change as a ratio: 0.12 renders +12%
  deltaFormat?: (value: number) => string // replaces the default signed percent
  deltaGoodWhenUp?: boolean // false for a cost: up turns red; default true
  trend?: never
}

export type StatProps = StatTrendProps | StatDeltaProps

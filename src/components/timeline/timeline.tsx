import {
  createContext,
  type PropsWithChildren,
  useContext,
  useId,
  useMemo,
} from 'react'
import { tv } from 'tailwind-variants'

import { REVEAL_FAILSAFE } from '@/components/reveal/reveal.shared'
import { useInView } from '@/internal/use-in-view'

import type {
  TimelineGroupProps,
  TimelineItemProps,
  TimelineProps,
} from './timeline.types'

export const styles = tv({
  defaultVariants: {
    status: 'pending',
  },
  slots: {
    body: 'timeline-body flex min-w-0 flex-1 flex-col gap-1 pb-6',
    connector:
      'timeline-connector absolute top-6 bottom-0 left-1.75 w-px bg-border',
    content: 'timeline-content text-muted-foreground text-sm',
    // A <fieldset> (a group, like the ARIA role it replaces) keeps a
    // min-content floor and its own border and padding; this resets them.
    group:
      'timeline-group m-0 flex min-w-0 flex-col border-0 p-0 pb-6 last:pb-0',
    groupItems: 'timeline-group-items flex flex-col',
    groupLabel:
      'timeline-group-label mb-3 font-medium text-muted-foreground text-xs uppercase tracking-wide',
    item: 'timeline-item relative flex gap-3 last:[&_.timeline-connector]:hidden last:[&_.timeline-body]:pb-0',
    marker:
      'timeline-marker relative z-10 mt-1 flex size-4 shrink-0 items-center justify-center rounded-full border-2 bg-background [&_svg]:size-3',
    meta: 'timeline-meta text-muted-foreground text-xs',
    root: 'timeline flex w-full flex-col',
    title: 'timeline-title font-medium text-foreground text-sm',
  },
  variants: {
    animateOnView: {
      true: {
        connector:
          'origin-top transition-transform duration-700 ease-out motion-reduce:transition-none',
        marker:
          'transition-transform duration-500 ease-out motion-reduce:transition-none',
      },
    },
    compact: {
      true: {
        body: 'pb-3',
        group: 'pb-3',
        groupLabel: 'mb-2',
      },
    },
    held: {
      true: {
        connector:
          'scale-y-0 motion-reduce:scale-y-100 noscript:scale-y-100 print:scale-y-100',
        marker:
          'scale-0 motion-reduce:scale-100 noscript:scale-100 print:scale-100',
      },
    },
    late: {
      true: {
        connector: REVEAL_FAILSAFE,
        marker: REVEAL_FAILSAFE,
      },
    },
    metaPlacement: {
      below: {},
      // The column of the time, the gap after it, and then the line.
      left: {
        connector: 'left-[4.1875rem]',
        meta: 'mt-1 w-12 shrink-0 text-right tabular-nums',
      },
    },
    status: {
      current: {
        marker: 'border-primary bg-primary text-primary-foreground',
      },
      done: {
        marker: 'border-primary bg-primary text-primary-foreground',
      },
      error: {
        marker: 'border-destructive bg-destructive text-destructive-foreground',
        title: 'text-destructive',
      },
      pending: {
        marker: 'border-border bg-muted',
      },
    },
  },
})

/**
 * What the root decides and the item draws, so it travels by context.
 * It used to be read only where it was declared: the root computed a
 * `body` class it never rendered, and every item rebuilt its own spacing
 * without it — the prop was accepted, documented, and did nothing.
 */
const TimelineContext = createContext<Required<TimelineProps>>({
  animateOnView: false,
  compact: false,
  metaPlacement: 'below',
})

/** The wait between two entries that come into view together. */
const STEP_MILLISECONDS = 150

function TimelineRoot({
  animateOnView = false,
  children,
  compact = false,
  metaPlacement = 'below',
}: PropsWithChildren<TimelineProps>) {
  const value = useMemo(
    () => ({
      animateOnView,
      compact,
      metaPlacement,
    }),
    [animateOnView, compact, metaPlacement],
  )
  const { root } = styles({
    compact,
  })

  return (
    <TimelineContext value={value}>
      <div className={root()} data-testid="timeline">
        {children}
      </div>
    </TimelineContext>
  )
}

function TimelineItem({
  children,
  icon,
  meta,
  status = 'pending',
  title,
}: PropsWithChildren<TimelineItemProps>) {
  const context = useContext(TimelineContext)
  const { animateOnView, compact, metaPlacement } = context
  const { index, ref, state } = useInView<HTMLDivElement>({
    enabled: animateOnView,
    group: context,
  })
  const {
    body,
    connector,
    content,
    item,
    marker,
    meta: metaSlot,
    title: titleSlot,
  } = styles({
    animateOnView,
    compact,
    held: state !== 'shown',
    late: state === 'idle',
    metaPlacement,
    status,
  })
  const wait =
    index > 0
      ? {
          transitionDelay: `${index * STEP_MILLISECONDS}ms`,
        }
      : undefined
  const metaColumn = metaPlacement === 'left'
  const metaText =
    meta || metaColumn ? (
      <span className={metaSlot()} data-testid="timeline-meta">
        {meta}
      </span>
    ) : null

  return (
    <div
      className={item()}
      data-reveal={animateOnView ? state : undefined}
      data-status={status}
      data-testid="timeline-item"
      ref={ref}
    >
      {metaColumn ? metaText : null}
      <span aria-hidden="true" className={connector()} style={wait} />
      <span className={marker()} data-testid="timeline-marker" style={wait}>
        {icon}
      </span>
      <div className={body()}>
        <span className={titleSlot()} data-testid="timeline-title">
          {title}
        </span>
        {metaColumn ? null : metaText}
        {children ? <div className={content()}>{children}</div> : null}
      </div>
    </div>
  )
}

/**
 * A period's entries under their date heading. The label is a real heading so
 * the months are landmarks a screen reader can jump between, and it names the
 * group, so an entry read on its own still says which period it is in.
 */
function TimelineGroup({
  children,
  headingLevel = 3,
  label,
}: PropsWithChildren<TimelineGroupProps>) {
  const { compact } = useContext(TimelineContext)
  const labelId = useId()
  const { group, groupItems, groupLabel } = styles({
    compact,
  })
  const Heading = `h${headingLevel}` as const

  return (
    // A <fieldset> is the native group: the same role="group" named by the
    // heading, with no ARIA standing in for an element that exists.
    <fieldset
      aria-labelledby={labelId}
      className={group()}
      data-testid="timeline-group"
    >
      <Heading className={groupLabel()} id={labelId}>
        {label}
      </Heading>
      <div className={groupItems()}>{children}</div>
    </fieldset>
  )
}

const Timeline = Object.assign(TimelineRoot, {
  Group: TimelineGroup,
  Item: TimelineItem,
})

export { Timeline }

import { type PropsWithChildren, useMemo } from 'react'
import { tv } from 'tailwind-variants'

import { useInView } from '@/internal/use-in-view'

import { StepsContext, useSteps } from './steps.context'
import type { StepsItemProps, StepsProps } from './steps.types'

export const styles = tv({
  compoundVariants: [
    {
      class: {
        marker: 'before:content-[counter(steps,decimal-leading-zero)]',
      },
      hasIcon: false,
      padded: true,
    },
    {
      class: {
        marker: 'before:content-[counter(steps)]',
      },
      hasIcon: false,
      padded: false,
    },
  ],
  defaultVariants: {
    from: 'md',
  },
  slots: {
    connector: [
      'steps-connector absolute top-3.5 left-10 hidden h-px origin-left',
      'bg-linear-to-r from-primary/50 to-border',
      'transition-transform duration-[900ms] ease-out motion-reduce:transition-none',
      // One stretch after the other, for as many steps as anyone reads.
      '[li:nth-child(2)>&]:delay-300 [li:nth-child(3)>&]:delay-600 [li:nth-child(n+4)>&]:delay-900',
    ],
    content: 'steps-content text-muted-foreground text-sm',
    item: 'steps-item relative flex min-w-0 flex-col gap-2 [counter-increment:steps] last:[&>.steps-connector]:hidden',
    marker: [
      'steps-marker mb-2 flex size-7 items-center justify-center rounded-full border border-primary/50',
      'text-primary text-xs tabular-nums [&_svg]:size-4',
    ],
    root: 'steps-root m-0 grid list-none gap-8 p-0 [counter-reset:steps]',
    title: 'steps-title font-heading font-medium text-foreground text-lg',
  },
  variants: {
    from: {
      lg: {
        connector: '-right-6 lg:block',
        root: 'lg:auto-cols-fr lg:grid-flow-col',
      },
      md: {
        connector: '-right-6 md:block',
        root: 'md:auto-cols-fr md:grid-flow-col',
      },
      sm: {
        connector: '-right-6 sm:block',
        root: 'sm:auto-cols-fr sm:grid-flow-col',
      },
    },
    hasIcon: {
      false: {},
      true: {},
    },
    isDrawn: {
      false: {
        connector:
          'scale-x-0 motion-reduce:scale-x-100 noscript:scale-x-100 print:scale-x-100',
      },
      true: {
        connector: 'scale-x-100',
      },
    },
    padded: {
      false: {},
      true: {},
    },
  },
})

/** How something is done, in order. Nothing in it is active or pressed. */
function StepsRoot({
  animateOnView = false,
  children,
  from = 'md',
  padded = false,
}: PropsWithChildren<StepsProps>) {
  const { ref, state } = useInView<HTMLOListElement>({
    enabled: animateOnView,
  })
  const isDrawn = state === 'shown'
  const value = useMemo(
    () => ({
      from,
      isDrawn,
      padded,
    }),
    [from, isDrawn, padded],
  )
  const { root } = styles({
    from,
  })

  return (
    <StepsContext value={value}>
      <ol
        className={root()}
        data-state={state}
        data-testid="steps-root"
        ref={ref}
        // biome-ignore lint/a11y/noRedundantRoles: Safari stops announcing a list drawn without its markers
        role="list"
      >
        {children}
      </ol>
    </StepsContext>
  )
}

function StepsItem({
  children,
  headingLevel = 3,
  icon,
  title,
}: PropsWithChildren<StepsItemProps>) {
  const { from, isDrawn, padded } = useSteps()
  const Heading = `h${headingLevel}` as const
  const slots = styles({
    from,
    hasIcon: Boolean(icon),
    isDrawn,
    padded,
  })

  return (
    <li className={slots.item()} data-testid="steps-item">
      <span aria-hidden="true" className={slots.connector()} />
      <span
        aria-hidden="true"
        className={slots.marker()}
        data-testid="steps-marker"
      >
        {icon}
      </span>
      <Heading className={slots.title()}>{title}</Heading>
      {children ? <div className={slots.content()}>{children}</div> : null}
    </li>
  )
}

const Steps = Object.assign(StepsRoot, {
  Item: StepsItem,
})

export { Steps }

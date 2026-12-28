import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip'
import {
  Children,
  createContext,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { tv } from 'tailwind-variants'
import { Button } from '@/components/button'
import { usePortalContainer } from '@/components/portal-provider'
import { tooltipStyles } from '@/components/tooltip/tooltip'
import { DisabledReason } from '@/components/tooltip/tooltip.composed'
import { useTuryMessages } from '@/components/tury-messages-provider'
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from '@/internal/icons'
import { cn } from '@/support/utils'

import type {
  StepFragment,
  StepFragmentProps,
  StepperCompletedProps,
  StepperNextProps,
  StepperPreviousProps,
  StepperProps,
  StepperStepProps,
  StepState,
  UseStepperReturn,
} from './stepper.types'

const stepper = tv({
  // Two entries can set the vertical offset that centres the connector under
  // the indicator, and tailwind-variants keeps the last conflicting utility, so
  // the dotted entry has to stay after the size entries to win that margin.
  // The min size on each connector is what guarantees the rule is drawn at all:
  // its flex-1 only wins space once the step grows, and a step with no free
  // space around it would otherwise resolve that flex-1 to zero.
  compoundVariants: [
    {
      class: {
        connector: 'h-0.5 min-w-4',
      },
      connector: 'line',
      orientation: 'horizontal',
    },
    {
      class: {
        connector: 'h-0 min-w-4 border-t-2 border-dashed',
      },
      connector: 'dashed',
      orientation: 'horizontal',
    },
    {
      class: {
        connector: 'min-h-4 w-0.5',
      },
      connector: 'line',
      orientation: 'vertical',
    },
    {
      class: {
        connector: 'min-h-4 w-0 border-l-2 border-dashed',
      },
      connector: 'dashed',
      orientation: 'vertical',
    },
    {
      class: {
        connector: 'ms-6',
      },
      orientation: 'vertical',
      size: 'lg',
    },
    {
      class: {
        connector: 'ms-5',
      },
      orientation: 'vertical',
      size: 'md',
    },
    {
      class: {
        connector: 'ms-4',
      },
      orientation: 'vertical',
      size: 'sm',
    },
    {
      class: {
        connector: 'ms-2',
      },
      orientation: 'vertical',
      variant: 'dotted',
    },
    {
      class: {
        trigger: 'h-8',
      },
      size: 'sm',
      variant: 'path',
    },
    {
      class: {
        trigger: 'h-10',
      },
      size: 'md',
      variant: 'path',
    },
    {
      class: {
        trigger: 'h-12',
      },
      size: 'lg',
      variant: 'path',
    },
  ],
  defaultVariants: {
    actionsJustify: 'start',
    connector: 'line',
    iconPosition: 'left',
    orientation: 'horizontal',
    radius: 'xl',
    size: 'md',
    variant: 'numbered',
    wrap: true,
  },
  slots: {
    // Every child that is not a Step or Completed (Previous, Next) lands in
    // this row; `actionsJustify` says where along it they sit.
    actions: 'stepper-actions flex items-center gap-2',
    completed: 'stepper-completed mt-4 flex-1 outline-none',
    connector: 'stepper-connector flex-1 transition-colors',
    content:
      'stepper-content mt-4 flex-1 outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
    description: 'stepper-description text-muted-foreground text-xs',
    // An error paints the solid destructive pair (destructive and its
    // foreground), the tokens a theme already sets for danger; the hidden
    // error text says it to assistive technology.
    errorText: 'stepper-error-text sr-only',
    indicator:
      'stepper-indicator inline-flex shrink-0 items-center justify-center bg-muted font-medium text-muted-foreground transition-colors data-[state=stepCompleted]:bg-primary data-[state=stepError]:bg-destructive data-[state=stepProgress]:bg-primary data-[state=stepCompleted]:text-primary-foreground data-[state=stepError]:text-destructive-foreground data-[state=stepProgress]:text-primary-foreground',
    label:
      'stepper-label font-medium text-foreground text-sm data-[state=stepError]:text-destructive',
    list: 'stepper-list flex w-full items-center justify-between gap-2',
    optional: 'stepper-optional text-muted-foreground text-xs',
    namePositioner: 'stepper-name-positioner tooltip-positioner isolate z-50',
    nameTrigger: 'stepper-name-trigger flex w-full min-w-0',
    panels: 'stepper-panels flex min-h-0 flex-1 flex-col',
    reasonName: 'stepper-reason-name block font-medium',
    root: 'stepper-root flex min-h-0 w-full',
    // The chevron of a path stage. It paints on its own layer behind the
    // label so the trigger stays rectangular: a clip-path on the trigger
    // itself would clip its focus ring away. A middle stage is notched on the
    // left and pointed on the right; the first has a flat left edge, the last
    // a flat right edge, and a lone stage is a plain box.
    shape: [
      'stepper-shape absolute inset-0 -z-10 bg-muted transition-colors',
      '[clip-path:polygon(0_0,calc(100%_-_0.75rem)_0,100%_50%,calc(100%_-_0.75rem)_100%,0_100%,0.75rem_50%)]',
      'group-first/step:[clip-path:polygon(0_0,calc(100%_-_0.75rem)_0,100%_50%,calc(100%_-_0.75rem)_100%,0_100%)]',
      'group-last/step:[clip-path:polygon(0_0,100%_0,100%_100%,0_100%,0.75rem_50%)]',
      'group-only/step:[clip-path:none]',
      'data-[state=stepCompleted]:bg-primary/15 data-[state=stepError]:bg-destructive/15 data-[state=stepProgress]:bg-primary',
    ],
    step: 'stepper-step flex min-w-0 items-center gap-2',
    trigger:
      'stepper-trigger inline-flex cursor-pointer items-center gap-2 rounded-md p-1 outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
    triggerBody: 'stepper-trigger-body flex min-w-0 flex-col text-left',
  },
  variants: {
    actionsJustify: {
      between: {
        actions: 'justify-between',
      },
      end: {
        actions: 'justify-end',
      },
      start: {
        actions: 'justify-start',
      },
    },
    connector: {
      dashed: {
        connector: 'border-border data-[state=stepCompleted]:border-primary',
        step: 'grow last:grow-0',
      },
      line: {
        connector: 'bg-border data-[state=stepCompleted]:bg-primary',
        step: 'grow last:grow-0',
      },
      none: {},
    },
    iconPosition: {
      left: {
        trigger: 'flex-row',
      },
      right: {
        trigger: 'flex-row-reverse',
      },
    },
    orientation: {
      horizontal: {
        list: 'flex-row',
        root: 'flex-col gap-4',
      },
      vertical: {
        list: 'h-full flex-col items-stretch',
        root: 'flex-row gap-6',
        step: 'flex-col items-start',
      },
    },
    radius: {
      full: {
        indicator: 'rounded-full',
      },
      lg: {
        indicator: 'rounded-lg',
      },
      md: {
        indicator: 'rounded-md',
      },
      none: {
        indicator: 'rounded-none',
      },
      sm: {
        indicator: 'rounded-sm',
      },
      xl: {
        indicator: 'rounded-xl',
      },
    },
    size: {
      lg: {
        description: 'text-sm',
        indicator: 'size-10 text-base [&>svg]:size-5',
        label: 'text-base',
      },
      md: {
        description: 'text-xs',
        indicator: 'size-8 text-sm [&>svg]:size-4',
        label: 'text-sm',
      },
      sm: {
        description: 'text-(length:--text-caption)',
        indicator: 'size-6 text-xs [&>svg]:size-3.5',
        label: 'text-xs',
      },
    },
    variant: {
      dotted: {
        indicator: 'size-2.5',
      },
      icon: {},
      numbered: {},
      // A path stage narrower than its label truncates it. The body centres
      // the label in a column, which sizes a nowrap child to its full text,
      // so without the cap the label spills out both sides and runs under
      // the check beside it.
      path: {
        description: 'sr-only',
        indicator:
          'size-auto bg-transparent text-current data-[state=stepCompleted]:bg-transparent data-[state=stepError]:bg-transparent data-[state=stepProgress]:bg-transparent data-[state=stepCompleted]:text-current data-[state=stepError]:text-current data-[state=stepProgress]:text-current',
        label:
          'block max-w-full truncate text-current data-[state=stepError]:text-current',
        list: 'flex-nowrap gap-0',
        optional: 'sr-only',
        // The current stage never gives up its name: it keeps at least its
        // content's width and the others share what is left. When every name
        // fits, all stages stay the same width.
        step: 'group/step -ms-2 flex-1 first:ms-0 aria-[current=step]:min-w-max',
        trigger:
          'relative isolate w-full min-w-0 justify-center gap-1.5 rounded-none px-5 text-muted-foreground focus-visible:z-10 disabled:cursor-default disabled:opacity-100 aria-disabled:cursor-default aria-disabled:opacity-100 data-[state=stepCompleted]:text-foreground data-[state=stepError]:text-destructive data-[state=stepProgress]:text-primary-foreground',
        triggerBody: 'min-w-0 items-center text-center',
      },
    },
    wrap: {
      true: {
        list: 'flex-wrap',
      },
    },
  },
})

type StepperContextValue = {
  active: number
  allowNextStepsSelect: boolean
  goTo: (step: number) => void
  isFirst: boolean
  isLast: boolean
  isStepActive: (step: number) => boolean
  isStepCompleted: (step: number) => boolean
  next: () => void
  previous: () => void
  totalSteps: number
}

const StepperContext = createContext<StepperContextValue | null>(null)

function useStepperContext(componentName: string): StepperContextValue {
  const stepperContext = useContext(StepperContext)
  if (!stepperContext) {
    throw new Error(`${componentName} must be rendered inside <Stepper>.`)
  }
  return stepperContext
}

function useStepper(): UseStepperReturn {
  const {
    active,
    goTo,
    isFirst,
    isLast,
    isStepActive,
    isStepCompleted,
    totalSteps,
  } = useStepperContext('useStepper')
  return {
    active,
    goTo,
    isFirst,
    isLast,
    isStepActive,
    isStepCompleted,
    totalSteps,
  }
}

function isStepperStep(
  child: ReactNode,
): child is ReactElement<StepperStepProps> {
  const isElement = isValidElement(child)
  if (!isElement) {
    return false
  }
  return child.type === StepperStep
}

function isStepperCompleted(
  child: ReactNode,
): child is ReactElement<StepperCompletedProps> {
  const isElement = isValidElement(child)
  if (!isElement) {
    return false
  }
  return child.type === StepperCompleted
}

// A panel only earns its place when it has something to show: Children.toArray
// drops null, undefined and booleans, and an empty string paints nothing.
function hasContent(node: ReactNode): boolean {
  return Children.toArray(node).some((child) => child !== '')
}

function resolveStepState(stepIndex: number, active: number): StepState {
  if (stepIndex === active) {
    return 'stepProgress'
  }
  if (stepIndex < active) {
    return 'stepCompleted'
  }
  return 'stepInactive'
}

function renderFragment(
  fragment: StepFragment | undefined,
  fallback: ReactNode,
  properties: StepFragmentProps,
): ReactNode {
  if (fragment === undefined || fragment === null) {
    return fallback
  }
  if (typeof fragment === 'function') {
    const Component = fragment
    return <Component {...properties} />
  }
  return fragment
}

/**
 * An error wins over a custom icon: the mark is what says "this step is
 * wrong" to the eye, beside the red fill. A fragment component is the
 * exception — it is handed `stepError` and draws that state itself.
 */
function renderErrorMark(
  fragment: StepFragment | undefined,
  properties: StepFragmentProps,
): ReactNode {
  if (typeof fragment === 'function') {
    return renderFragment(fragment, <AlertCircle />, properties)
  }
  return <AlertCircle />
}

function focusFirstHeading(container: HTMLElement | null) {
  if (!container) {
    return
  }
  const heading = container.querySelector<HTMLElement>(
    'h1, h2, h3, h4, h5, h6, [data-stepper-focus]',
  )
  heading?.focus?.()
}

const { arrow: tooltipArrow, popup: tooltipPopup } = tooltipStyles()
const { namePositioner } = stepper()

type StepNameProps = {
  children: ReactNode
  className: string
  /** The stage's whole name, while its chevron shows only part of it. */
  name?: ReactNode
}

/**
 * A path stage's full name, on hover and on keyboard focus, while its label is
 * cut short. The wrapper stays mounted whether or not the name is cut, so a
 * resize that starts or stops the truncation never remounts the stage under
 * the reader's focus. The popup is hidden from assistive technology: the full
 * name is already the stage's accessible name.
 */
function StepName({ children, className, name }: StepNameProps) {
  const portalContainer = usePortalContainer()
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const shown = name !== undefined && name !== null && name !== ''

  return (
    <TooltipPrimitive.Provider delay={200}>
      <TooltipPrimitive.Root
        disabled={!shown}
        onOpenChange={(next, details) => {
          if (details.reason === 'trigger-hover' || !next) {
            setHovered(next)
          }

          if (details.reason === 'escape-key') {
            setFocused(false)
          }
        }}
        open={shown && (hovered || focused)}
      >
        <TooltipPrimitive.Trigger
          render={
            <span
              className={className}
              data-slot="stepper-name-trigger"
              onBlur={(event) => {
                const focusStaysInside = event.currentTarget.contains(
                  event.relatedTarget,
                )

                if (!focusStaysInside) {
                  setFocused(false)
                }
              }}
              onFocus={() => setFocused(true)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  setFocused(false)
                  setHovered(false)
                }
              }}
            />
          }
        >
          {children}
        </TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal container={portalContainer}>
          <TooltipPrimitive.Positioner
            className={namePositioner()}
            side="top"
            sideOffset={4}
          >
            <TooltipPrimitive.Popup
              aria-hidden
              className={tooltipPopup()}
              data-testid="stepper-name-tooltip"
            >
              {name}
              <TooltipPrimitive.Arrow className={tooltipArrow()} />
            </TooltipPrimitive.Popup>
          </TooltipPrimitive.Positioner>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  )
}

function renderStepName(
  isPath: boolean,
  className: string,
  name: ReactNode,
  stage: ReactElement,
): ReactNode {
  if (!isPath) {
    return stage
  }

  return (
    <StepName className={className} name={name}>
      {stage}
    </StepName>
  )
}

/** Which path stages show only part of their label, by step index. */
function useClippedLabels(
  enabled: boolean,
  listRef: React.RefObject<HTMLOListElement | null>,
  active: number,
  steps: readonly unknown[],
) {
  const [clipped, setClipped] = useState<readonly boolean[]>([])

  useLayoutEffect(() => {
    const list = listRef.current

    if (!(enabled && list)) {
      return
    }

    const measure = () => {
      const steps = list.querySelectorAll<HTMLElement>(
        ':scope > [data-slot="stepper-step"]',
      )
      const next = Array.from(steps, (step) => {
        const label = step.querySelector<HTMLElement>(
          '[data-slot="stepper-label"]',
        )

        return label ? label.scrollWidth > label.clientWidth : false
      })

      setClipped((previous) => {
        const sameLength = previous.length === next.length
        const sameValues = previous.every(
          (value, index) => value === next[index],
        )

        return sameLength && sameValues ? previous : next
      })
    }

    measure()

    const observer = new ResizeObserver(measure)
    observer.observe(list)

    return () => observer.disconnect()
  }, [enabled, active, steps])

  return clipped
}

function StepperRoot({
  active,
  actionsJustify = 'start',
  allowNextStepsSelect = false,
  autoFocus = false,
  children,
  completedIcon,
  connector = 'line',
  icon,
  iconPosition = 'left',
  iconSize,
  keepMounted = false,
  onActiveChange,
  orientation = 'horizontal',
  progressIcon,
  radius = 'xl',
  size = 'md',
  variant = 'numbered',
  wrap = true,
}: React.PropsWithChildren<StepperProps>) {
  const labels = useTuryMessages()
  // A path is one row of chevrons: they are their own separators and cannot
  // stack or wrap, so the layout props it cannot honour are set aside here
  // rather than half-applied.
  const isPath = variant === 'path'
  const layout = isPath
    ? {
        connector: 'none' as const,
        orientation: 'horizontal' as const,
        wrap: false,
      }
    : {
        connector,
        orientation,
        // A vertical list never breaks into a second column: wrapping is a
        // horizontal answer to a row that runs out of width.
        wrap: orientation === 'horizontal' && wrap,
      }
  const styles = stepper({
    ...layout,
    actionsJustify,
    iconPosition,
    radius,
    size,
    variant,
  })

  const childArray = useMemo(() => Children.toArray(children), [children])
  const stepElements = useMemo(
    () => childArray.filter(isStepperStep),
    [childArray],
  )
  const completedElement = useMemo(
    () => childArray.find(isStepperCompleted),
    [childArray],
  )
  const restElements = useMemo(
    () =>
      childArray.filter((child) => {
        const isStep = isStepperStep(child)
        if (isStep) {
          return false
        }
        const isCompleted = isStepperCompleted(child)
        return !isCompleted
      }),
    [childArray],
  )

  const totalSteps = stepElements.length
  const isFirst = active <= 0
  const isLast = active >= totalSteps - 1

  const previousActiveRef = useRef(active)
  const directionRef = useRef<'forward' | 'back' | 'none'>('none')
  const panelsRef = useRef<HTMLDivElement | null>(null)
  const liveMessageId = useId()
  const baseId = useId()
  const listRef = useRef<HTMLOListElement | null>(null)
  const clippedLabels = useClippedLabels(isPath, listRef, active, stepElements)

  if (active !== previousActiveRef.current) {
    directionRef.current =
      active > previousActiveRef.current ? 'forward' : 'back'
  } else {
    directionRef.current = 'none'
  }

  useEffect(() => {
    if (active === previousActiveRef.current) {
      return
    }
    const previousActive = previousActiveRef.current
    previousActiveRef.current = active
    if (autoFocus && active > previousActive) {
      const id = window.setTimeout(
        () => focusFirstHeading(panelsRef.current),
        0,
      )
      return () => window.clearTimeout(id)
    }
    return
  }, [active, autoFocus])

  const goTo = useCallback(
    (step: number) => {
      if (step === active) {
        return
      }
      onActiveChange?.(step)
    },
    [active, onActiveChange],
  )

  const next = useCallback(() => {
    onActiveChange?.(Math.min(active + 1, totalSteps))
  }, [active, onActiveChange, totalSteps])

  const previous = useCallback(() => {
    if (active > 0) {
      onActiveChange?.(active - 1)
    }
  }, [active, onActiveChange])

  const isStepActive = useCallback((step: number) => step === active, [active])
  const isStepCompleted = useCallback((step: number) => step < active, [active])

  const stepperContextValue: StepperContextValue = useMemo(
    () => ({
      active,
      allowNextStepsSelect,
      goTo,
      isFirst,
      isLast,
      isStepActive,
      isStepCompleted,
      next,
      previous,
      totalSteps,
    }),
    [
      active,
      allowNextStepsSelect,
      goTo,
      isFirst,
      isLast,
      isStepActive,
      isStepCompleted,
      next,
      previous,
      totalSteps,
    ],
  )

  const showCompleted = active >= totalSteps && completedElement
  // With nothing to show the panel area is not rendered at all: an empty
  // section still costs its top margin and the root's gap, which leaves a
  // path used as a status bar with dead space under it. Kept-mounted panels
  // stay in the DOM while any step has content, with the area hidden while
  // the active step has none.
  const activeHasContent = showCompleted
    ? hasContent(completedElement.props.children)
    : hasContent(stepElements[active]?.props.children)
  const anyStepHasContent = stepElements.some((stepElement) =>
    hasContent(stepElement.props.children),
  )
  const renderPanels =
    activeHasContent || (keepMounted && !showCompleted && anyStepHasContent)
  const indicatorIconStyle =
    iconSize !== undefined && !isPath
      ? {
          height: iconSize,
          width: iconSize,
        }
      : undefined

  const liveLabel = (() => {
    if (showCompleted) {
      return labels.stepper.completed
    }
    const current = stepElements[active]
    const labelNode = current?.props.label
    const label = typeof labelNode === 'string' ? labelNode : ''
    const step = labels.stepper.step(active + 1, totalSteps)
    return label ? `${step}: ${label}` : step
  })()

  return (
    <StepperContext.Provider value={stepperContextValue}>
      <div
        aria-describedby={liveMessageId}
        className={cn(styles.root())}
        data-actions-justify={actionsJustify}
        data-orientation={layout.orientation}
        data-size={size}
        data-slot="stepper-root"
        data-testid="stepper-root"
        data-variant={variant}
      >
        <ol
          aria-label="Stepper"
          className={styles.list()}
          data-slot="stepper-list"
          ref={listRef}
        >
          {stepElements.map((stepElement, index) => {
            const stepProps = stepElement.props
            const stepKey = `${baseId}-step-${index}`
            // Loading wins (the step is still being checked), then an error
            // over the position, so a finished step that turns invalid shows it.
            const state: StepState = stepProps.loading
              ? 'stepProgress'
              : stepProps.error
                ? 'stepError'
                : resolveStepState(index, active)
            const allowClick =
              stepProps.allowStepClick ??
              stepProps.allowStepSelect ??
              (allowNextStepsSelect || index < active)
            const isCurrent = index === active
            /**
             * Why the step cannot be opened. The consumer's reason first; else,
             * for a step ahead that only the linear default holds back, the
             * stepper's own — it knows the current step is not done. A step
             * closed by an explicit `allowStepClick={false}` gets no guess.
             */
            const reason = isCurrent
              ? undefined
              : (stepProps.disabledReason ??
                (index > active &&
                !allowNextStepsSelect &&
                stepProps.allowStepClick === undefined &&
                stepProps.allowStepSelect === undefined
                  ? labels.stepper.blocked
                  : undefined))
            let blocksSelection = !allowClick

            if (allowClick) {
              blocksSelection = Boolean(reason)
            }

            const isBlocked = blocksSelection && !isCurrent
            // A path stage cut short names itself in a tooltip; one that is
            // also blocked puts its name above the reason in the one it has.
            const nameCut =
              isPath && !isCurrent && clippedLabels[index] === true
            const shownReason =
              nameCut && reason ? (
                <>
                  <span
                    className={styles.reasonName()}
                    data-slot="stepper-reason-name"
                  >
                    {stepProps.label}
                  </span>
                  {reason}
                </>
              ) : (
                reason
              )
            const fragmentProps: StepFragmentProps = {
              state,
              step: index,
            }
            // A path stage is its label; only a finished or a loading stage
            // earns a mark beside it.
            const indicatorContent =
              variant === 'dotted' ||
              (isPath &&
                state !== 'stepCompleted' &&
                !(state === 'stepProgress' && stepProps.loading))
                ? null
                : state === 'stepError'
                  ? renderErrorMark(stepProps.icon ?? icon, fragmentProps)
                  : state === 'stepCompleted'
                    ? renderFragment(
                        stepProps.completedIcon ?? completedIcon,
                        <Check />,
                        fragmentProps,
                      )
                    : state === 'stepProgress' && stepProps.loading
                      ? renderFragment(
                          stepProps.progressIcon ?? progressIcon,
                          <Loader2 className="stepper-progress-icon animate-spin" />,
                          fragmentProps,
                        )
                      : renderFragment(
                          stepProps.icon ?? icon,
                          index + 1,
                          fragmentProps,
                        )

            const handleClick = () => {
              if (isBlocked || isCurrent) {
                return
              }
              goTo(index)
            }

            return (
              <li
                aria-current={isCurrent ? 'step' : undefined}
                className={styles.step()}
                data-slot="stepper-step"
                data-state={state}
                key={stepKey}
              >
                {renderStepName(
                  isPath,
                  styles.nameTrigger(),
                  nameCut && !reason ? stepProps.label : undefined,
                  <DisabledReason
                    display={isPath ? 'block' : 'inline'}
                    reason={shownReason}
                  >
                    {(a11y) => (
                      <ButtonPrimitive
                        aria-disabled={isBlocked}
                        className={styles.trigger()}
                        data-slot="stepper-trigger"
                        data-state={state}
                        disabled={isBlocked}
                        focusableWhenDisabled={Boolean(reason)}
                        id={`${baseId}-label-${index}`}
                        onClick={handleClick}
                        type="button"
                        {...a11y}
                      >
                        {isPath && (
                          <span
                            aria-hidden
                            className={styles.shape()}
                            data-slot="stepper-shape"
                            data-state={state}
                          />
                        )}
                        {(!isPath || indicatorContent !== null) && (
                          <span
                            className={styles.indicator()}
                            data-slot="stepper-indicator"
                            data-state={state}
                            style={{
                              ...indicatorIconStyle,
                            }}
                          >
                            {indicatorContent}
                          </span>
                        )}
                        {(stepProps.label ||
                          stepProps.description ||
                          stepProps.optional ||
                          state === 'stepError') && (
                          <span
                            className={styles.triggerBody()}
                            data-slot="stepper-trigger-body"
                          >
                            {stepProps.label && (
                              <span
                                className={styles.label()}
                                data-slot="stepper-label"
                                data-state={state}
                              >
                                {stepProps.label}
                              </span>
                            )}
                            {state === 'stepError' && (
                              <span
                                className={styles.errorText()}
                                data-slot="stepper-error-text"
                              >
                                {labels.stepper.error}
                              </span>
                            )}
                            {stepProps.optional && (
                              <span
                                className={styles.optional()}
                                data-slot="stepper-optional"
                              >
                                {labels.common.optional}
                              </span>
                            )}
                            {stepProps.description && (
                              <span
                                className={styles.description()}
                                data-slot="stepper-description"
                              >
                                {stepProps.description}
                              </span>
                            )}
                          </span>
                        )}
                      </ButtonPrimitive>
                    )}
                  </DisabledReason>,
                )}
                {layout.connector !== 'none' && index < totalSteps - 1 && (
                  <span
                    aria-hidden
                    className={styles.connector()}
                    data-connector={layout.connector}
                    data-slot="stepper-connector"
                    data-state={
                      index < active ? 'stepCompleted' : 'stepInactive'
                    }
                    data-testid="stepper-connector"
                  />
                )}
              </li>
            )
          })}
        </ol>

        {renderPanels && (
          <div
            className={styles.panels()}
            data-slot="stepper-panels"
            hidden={!activeHasContent}
            ref={panelsRef}
          >
            {showCompleted ? (
              <section
                aria-label={labels.stepper.completed}
                className={cn(styles.completed())}
                data-slot="stepper-completed"
                id={`${baseId}-completed`}
              >
                {completedElement?.props.children}
              </section>
            ) : keepMounted ? (
              stepElements.map((stepElement, index) => {
                const isActiveStep = index === active
                return (
                  <section
                    aria-labelledby={`${baseId}-label-${index}`}
                    className={cn(
                      styles.content(),
                      isActiveStep
                        ? 'fade-in-0 animate-in'
                        : 'pointer-events-none',
                    )}
                    data-direction={directionRef.current}
                    data-slot="stepper-content"
                    data-state={isActiveStep ? 'active' : 'inactive'}
                    hidden={!isActiveStep}
                    inert={!isActiveStep}
                    key={`${baseId}-panel-${index}`}
                  >
                    {stepElement.props.children}
                  </section>
                )
              })
            ) : (
              stepElements[active] && (
                <section
                  aria-labelledby={`${baseId}-label-${active}`}
                  className={cn(
                    styles.content(),
                    'fade-in-0 animate-in',
                    directionRef.current === 'forward' &&
                      'motion-safe:slide-in-from-right-2',
                    directionRef.current === 'back' &&
                      'motion-safe:slide-in-from-left-2',
                  )}
                  data-direction={directionRef.current}
                  data-slot="stepper-content"
                  data-state="active"
                  key={`${baseId}-panel-${active}`}
                >
                  {stepElements[active]?.props.children}
                </section>
              )
            )}
          </div>
        )}

        {restElements.length > 0 && (
          <div
            className={styles.actions()}
            data-slot="stepper-actions"
            data-testid="stepper-actions"
          >
            {restElements}
          </div>
        )}

        <span
          aria-atomic="true"
          aria-live="polite"
          className="stepper-live-region sr-only"
          id={liveMessageId}
          role="status"
        >
          {liveLabel}
        </span>
      </div>
    </StepperContext.Provider>
  )
}

function StepperStep(_props: React.PropsWithChildren<StepperStepProps>) {
  return null
}

function StepperCompleted(
  _props: React.PropsWithChildren<StepperCompletedProps>,
) {
  return null
}

function StepperPrevious({
  children,
  disabled,
  leftSection,
  loading,
  onClick,
  render,
  size,
  variant,
  ...properties
}: React.PropsWithChildren<StepperPreviousProps>) {
  const labels = useTuryMessages()
  const { active, isFirst, previous } = useStepperContext('Stepper.Previous')
  const isDisabled = disabled ?? isFirst

  const handleClick = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      event.preventDefault()
      if (isDisabled) {
        return
      }
      onClick?.(event, active)
      previous()
    },
    [active, isDisabled, onClick, previous],
  )

  if (render) {
    return render({
      disabled: isDisabled,
      onClick: handleClick,
    })
  }

  return (
    <Button
      {...properties}
      disabled={isDisabled}
      leftSection={leftSection ?? <ChevronLeft />}
      loading={loading}
      onClick={handleClick}
      size={size ?? 'md'}
      variant={variant ?? 'outline'}
    >
      {children ?? labels.stepper.previous}
    </Button>
  )
}

function StepperNext({
  children,
  disabled,
  lastChildren,
  loading,
  onClick,
  onLastClick,
  render,
  rightSection,
  size,
  variant,
  ...properties
}: React.PropsWithChildren<StepperNextProps>) {
  const labels = useTuryMessages()
  const { active, isLast, next } = useStepperContext('Stepper.Next')
  const isDisabled = disabled ?? false

  const handleClick = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      event.preventDefault()
      if (isDisabled) {
        return
      }
      onClick?.(event, active)
      if (isLast && onLastClick) {
        onLastClick()
        return
      }
      next()
    },
    [active, isDisabled, isLast, next, onClick, onLastClick],
  )

  if (render) {
    return render({
      disabled: isDisabled,
      isLast,
      onClick: handleClick,
    })
  }

  return (
    <Button
      {...properties}
      disabled={isDisabled}
      loading={loading}
      onClick={handleClick}
      rightSection={rightSection ?? (isLast ? undefined : <ChevronRight />)}
      size={size ?? 'md'}
      variant={variant ?? 'default'}
    >
      {isLast
        ? (lastChildren ?? children ?? labels.stepper.finish)
        : (children ?? labels.stepper.next)}
    </Button>
  )
}

const Stepper = Object.assign(StepperRoot, {
  Completed: StepperCompleted,
  Next: StepperNext,
  Previous: StepperPrevious,
  Step: StepperStep,
})

export { Stepper, useStepper }

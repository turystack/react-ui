import { Popover } from '@base-ui/react/popover'
import { Select as SelectPrimitive } from '@base-ui/react/select'
import { useDebounceCallback } from '@turystack/react-hooks'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { tv } from 'tailwind-variants'
import { Badge } from '@/components/badge'
import { Button } from '@/components/button'
import { useComponentDefaults } from '@/components/component-defaults-provider'
import { EmptyState } from '@/components/empty-state'
import {
  fieldInset,
  floatingLabelStyle,
  oneLineFloating,
  sectionInset,
  useFormFieldControl,
} from '@/components/form/form.context'
import {
  DEBOUNCE_MILLISECONDS,
  DEFAULT_SECTION_WIDTH,
} from '@/components/input/input.shared'
import { Loader } from '@/components/loader'
import { usePortalContainer } from '@/components/portal-provider'
import {
  DisabledReason,
  describedBy,
} from '@/components/tooltip/tooltip.composed'
import { useTuryMessages } from '@/components/tury-messages-provider'
import { Unavailable } from '@/components/unavailable'
import {
  Check,
  ChevronDown,
  ChevronUp,
  Plus,
  Search,
  X,
} from '@/internal/icons'
import { axes, searchText, spokenOr } from '@/support/utils'

import type {
  SelectCreatableOptions,
  SelectInfiniteProps,
  SelectProps,
} from './select.types'

const SELECT_POPUP_OFFSET = 8

/**
 * The trigger's right end: the chevron (or the clear button, the loader, a
 * rightSection icon — each a 1rem glyph) and the gap before it. A floating
 * label's lane stops there.
 */
const TRIGGER_END = '1.375rem'

/**
 * The geometry a floating label takes in a Select's root: it starts where the
 * value starts — after the left section's reserved width — and stops before
 * the trigger's right end.
 */
function selectFloatingStyle(
  labelFloating: boolean,
  size: 'sm' | 'md' | 'lg' | undefined,
  hasLeft: boolean,
): React.CSSProperties | undefined {
  if (!labelFloating) {
    return undefined
  }
  const resolvedSize = size ?? 'md'
  return floatingLabelStyle(
    oneLineFloating({
      end: `calc(${fieldInset(resolvedSize)} + ${TRIGGER_END})`,
      size: resolvedSize,
      start: hasLeft
        ? sectionInset(DEFAULT_SECTION_WIDTH)
        : fieldInset(resolvedSize),
    }),
  )
}

/** A left section reserves its width, as an Input's does. */
function leftSectionPadding(hasLeft: boolean): React.CSSProperties | undefined {
  return hasLeft
    ? {
        paddingLeft: DEFAULT_SECTION_WIDTH,
      }
    : undefined
}

const select = tv({
  defaultVariants: {
    floating: false,
    size: 'md',
    variant: 'default',
    width: 'full',
  },
  slots: {
    create: [
      'select-create flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2',
      'select-none text-left text-sm outline-none',
      'hover:bg-accent hover:text-accent-foreground',
      'focus-visible:bg-accent focus-visible:text-accent-foreground',
      'focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset',
      'disabled:pointer-events-none disabled:opacity-50',
    ],
    createLabel: 'select-create-label min-w-0 flex-1 truncate',
    checkbox: [
      'select-checkbox flex size-4 items-center justify-center rounded border border-input transition-colors',
      'data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground',
    ],
    // The clear control is the trigger's sibling, laid over the space the
    // trigger keeps free for it (clearSpace): a button nested inside the
    // trigger button would be an interactive element inside another.
    clearSpace: 'select-clear-space -mr-1 size-5 shrink-0',
    clearTrigger: [
      'select-clear-trigger absolute top-1/2 right-1.5 flex size-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded',
      'text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground',
      'focus-visible:ring-2 focus-visible:ring-ring/50',
    ],
    // The EmptyState brings its own padding; anything else given here does not.
    empty: [
      'select-empty text-center text-muted-foreground text-sm',
      'not-has-[>.empty-state]:px-3 not-has-[>.empty-state]:py-4',
    ],
    groupLabel:
      'select-group-label px-2.5 py-1.5 font-medium text-muted-foreground text-xs',
    item: [
      'select-item relative flex min-h-9 cursor-pointer items-center gap-2 rounded-md py-2 pr-8 pl-2.5',
      'select-none text-sm outline-none',
      'hover:bg-accent hover:text-accent-foreground',
      'focus-visible:bg-accent focus-visible:text-accent-foreground',
      'focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset',
      'data-highlighted:bg-accent data-highlighted:text-accent-foreground',
      'data-disabled:pointer-events-none data-disabled:opacity-50',
      'data-current:font-medium',
    ],
    itemCheck:
      'select-item-check pointer-events-none absolute right-2 flex size-4 items-center justify-center',
    list: 'select-list min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-1.5',
    multipleItem: [
      'select-multiple-item relative my-1 flex min-h-9 cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2',
      'select-none text-sm outline-none',
      'hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground',
      'data-disabled:pointer-events-none data-disabled:opacity-50',
    ],
    // A left section is laid over the trigger's start, on a reserved width
    // the trigger pads by, as an Input's is: centred in the box whatever the
    // value's line does.
    leftSection:
      'select-left-section pointer-events-none absolute top-1/2 left-0 flex -translate-y-1/2 items-center justify-center overflow-hidden',
    // Holds the trigger and its clear control; sized like the trigger.
    root: 'select-root relative flex',
    // At least the trigger's width (and 9rem), then as wide as its longest
    // option, so an option reads on one line — up to 32rem or the room
    // left on screen, where it wraps.
    popup: [
      'select-popup relative isolate z-50 flex max-h-64 w-max min-w-[max(var(--anchor-width),9rem)] max-w-[min(32rem,var(--available-width))] flex-col',
      'origin-(--transform-origin) overflow-hidden rounded-lg',
      'bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10',
      'data-open:fade-in-0 data-open:zoom-in-95 duration-100 data-open:animate-in',
      'data-closed:fade-out-0 data-closed:zoom-out-95 data-closed:animate-out',
    ],
    search: [
      'select-search flex shrink-0 items-center border-input border-b bg-popover px-2',
    ],
    searchInput: [
      'select-search-input w-full bg-transparent py-2 text-sm outline-none',
      'placeholder:text-muted-foreground',
    ],
    sentinel: 'select-sentinel h-1',
    trigger: [
      'select-trigger flex cursor-pointer items-center justify-between gap-1.5 rounded-lg',
      'relative whitespace-nowrap border border-input bg-transparent text-sm',
      'select-none outline-none transition-colors',
      'focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50',
      'data-popup-open:border-ring data-popup-open:ring-3 data-popup-open:ring-ring/50',
      'disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50',
      // Blocked by a reason: looks disabled, stays focusable (aria-disabled).
      'data-blocked:cursor-not-allowed data-blocked:bg-input/50 data-blocked:opacity-50',
      'data-placeholder:text-muted-foreground',
      'dark:bg-input/30 dark:disabled:bg-input/80',
    ],
    // The label is its own box so a long one ends in an ellipsis: text
    // straight in the flex row cannot truncate, it is only clipped.
    triggerLabel: 'select-trigger-label min-w-0 truncate',
    triggerValue:
      'select-trigger-value flex min-w-0 flex-1 items-center gap-2 overflow-hidden text-left',
  },
  variants: {
    // A floating label sits on top of the value: the value pads its top by
    // the label's line, and the trigger centres the two as one block. The
    // chevron and the sections stay centred in the box.
    floating: {
      false: {},
      true: {
        triggerValue: 'pt-(--field-label-line) leading-(--field-value-line)',
      },
    },
    size: {
      lg: {
        trigger: 'h-(--field-height-lg) px-(--field-inset-lg)',
      },
      md: {
        trigger: 'h-(--field-height-md) px-(--field-inset-md)',
      },
      sm: {
        trigger: 'h-(--field-height-sm) px-(--field-inset-sm)',
      },
    },
    width: {
      auto: {
        root: 'w-fit max-w-full shrink-0',
        trigger: 'w-fit max-w-full shrink-0',
      },
      full: {
        root: 'w-full min-w-0',
        trigger: 'w-full min-w-0',
      },
      lg: {
        root: 'w-96 max-w-full shrink-0',
        trigger: 'w-96 max-w-full shrink-0',
      },
      md: {
        root: 'w-72 max-w-full shrink-0',
        trigger: 'w-72 max-w-full shrink-0',
      },
      sm: {
        root: 'w-56 max-w-full shrink-0',
        trigger: 'w-56 max-w-full shrink-0',
      },
    },
    variant: {
      default: {},
      ghost: {
        trigger:
          'border-transparent bg-transparent focus-visible:border-transparent disabled:bg-transparent data-blocked:bg-transparent data-popup-open:border-transparent dark:bg-transparent dark:data-blocked:bg-transparent dark:disabled:bg-transparent',
      },
    },
  },
})

function getLabel<T>(
  option: T,
  extractor: keyof T | ((option: T) => string),
): string {
  return typeof extractor === 'function'
    ? extractor(option)
    : String(option[extractor as keyof T])
}

function getValue<T, OutputValue>(
  option: T,
  extractor: keyof T | ((option: T) => OutputValue),
): OutputValue {
  return typeof extractor === 'function'
    ? extractor(option)
    : (option[extractor as keyof T] as unknown as OutputValue)
}

function toKey<OutputValue>(value: OutputValue): string {
  if (value === null || value === undefined) {
    return ''
  }
  return typeof value === 'string' ? value : JSON.stringify(value)
}

function useSearchChange(
  onSearchChange: ((query: string) => void) | undefined,
  debounce: boolean | undefined,
) {
  const emitDebounced = useDebounceCallback(
    (query: string) => onSearchChange?.(query),
    DEBOUNCE_MILLISECONDS,
  )

  return useCallback(
    (query: string) => {
      if (!onSearchChange) {
        return
      }
      if (!debounce) {
        onSearchChange(query)
        return
      }
      emitDebounced(query)
    },
    [debounce, emitDebounced, onSearchChange],
  )
}

/**
 * Whether the query on screen is worth offering as a new option, and what
 * happens when the offer is taken.
 *
 * The offer is withheld while an option already carries that label, because a
 * list that offers to create the row sitting right under it is asking the
 * reader to make a duplicate. `allowDuplicates` is for the caller who really
 * does keep two things of the same name.
 */
function useCreatable<T>({
  creatable,
  creatableOptions,
  labelOf,
  options,
  query,
  onCreated,
}: {
  creatable: boolean | undefined
  creatableOptions: SelectCreatableOptions | undefined
  labelOf: (option: T) => string
  options: T[]
  query: string
  onCreated: () => void
}) {
  const [creating, setCreating] = useState(false)
  const trimmed = query.trim()
  const minLength = creatableOptions?.minLength ?? 1

  const taken = options.some(
    (option) => labelOf(option).toLowerCase() === trimmed.toLowerCase(),
  )

  const isCreatable = Boolean(creatable)
  const offered =
    isCreatable &&
    trimmed.length >= minLength &&
    trimmed.length > 0 &&
    (creatableOptions?.allowDuplicates === true || !taken)

  const create = async () => {
    if (creating) {
      return
    }

    setCreating(true)
    try {
      await Promise.resolve(creatableOptions?.onCreate?.(trimmed))
    } finally {
      setCreating(false)
    }
    onCreated()
  }

  return {
    create,
    creating,
    offered,
    position: creatableOptions?.position ?? 'top',
    query: trimmed,
  }
}

function SelectCreateRow({
  className,
  labelClassName,
  creating,
  onCreate,
  query,
  text,
}: {
  className: string
  labelClassName: string
  creating: boolean
  onCreate: () => void
  query: string
  text: (query: string) => string
}) {
  return (
    <button
      className={className}
      data-testid="select-create"
      disabled={creating}
      onClick={onCreate}
      type="button"
    >
      {creating ? (
        <Loader decorative size="sm" />
      ) : (
        <Plus className="select-create-icon size-4 shrink-0 text-muted-foreground" />
      )}
      <span className={labelClassName}>{text(query)}</span>
    </button>
  )
}

/**
 * Watches the sentinel at the bottom of the list and asks for the next page.
 *
 * A **ref callback**, not a ref object read from an effect. The list lives
 * inside a popup that is not in the DOM until it opens, and the non-searchable
 * Select keeps its open state inside Base UI — opening it re-renders nothing
 * here. An effect therefore ran exactly once, on mount, with the popup shut and
 * the sentinel not yet created, read `null`, and returned. The observer was
 * never attached, so `onLoadMore` never fired and `loadingMore` never turned
 * true: infinite scroll looked wired up and did nothing.
 *
 * React calls a ref callback when the node mounts, whatever caused it, which is
 * the one signal that does not depend on this component re-rendering.
 */
function useInfiniteSentinel(infinite: SelectInfiniteProps | undefined) {
  const observerRef = useRef<IntersectionObserver | null>(null)

  /**
   * Read through a ref so the observer is built once per sentinel rather than
   * once per render — callers pass `infinite` as an object literal, so its
   * identity changes constantly while its meaning does not.
   */
  const latest = useRef(infinite)
  latest.current = infinite

  useEffect(
    () => () => {
      observerRef.current?.disconnect()
      observerRef.current = null
    },
    [],
  )

  return useCallback((node: HTMLDivElement | null) => {
    observerRef.current?.disconnect()
    observerRef.current = null

    if (!node || !latest.current?.onLoadMore) {
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const state = latest.current

        if (entries[0].isIntersecting && state?.hasMore && !state.loadingMore) {
          state.onLoadMore?.()
        }
      },
      {
        threshold: 0.1,
      },
    )

    observer.observe(node)
    observerRef.current = observer
  }, [])
}

function SelectLoadingMore({ text }: { text?: string }) {
  return (
    <div
      className="select-loading-more flex items-center justify-center gap-2 py-2 text-muted-foreground text-sm"
      data-testid="select-loading-more"
    >
      <Loader size="sm" />
      {text}
    </div>
  )
}

type WithoutSelectData<P> = P extends unknown
  ? Omit<P, 'options' | 'outcome'>
  : never

type ResolvedSelectProps<T, InputValue, OutputValue> = WithoutSelectData<
  SelectProps<T, InputValue, OutputValue>
> & {
  options: T[]
}

// Words alone get the icon and the centre; a node is drawn as it was given.
function SelectEmpty({ emptySection }: { emptySection?: React.ReactNode }) {
  const labels = useTuryMessages()
  const content = emptySection ?? labels.select.empty

  return typeof content === 'string' ? (
    <EmptyState icon={<Search />} size="sm" title={content} />
  ) : (
    content
  )
}

/**
 * The states of a read collapse into the props the field already has.
 *
 * A failed read deliberately does not disable the trigger: a disabled control
 * fires no pointer events, so the reason inside the popup would be
 * unreachable, which is worse than no reason at all.
 */
function useSelectData<T, InputValue, OutputValue>(
  properties: SelectProps<T, InputValue, OutputValue>,
): ResolvedSelectProps<T, InputValue, OutputValue> {
  const labels = useTuryMessages()
  const { options, outcome, ...rest } = properties
  const resolve = (extra: Record<string, unknown>) =>
    ({ ...rest, ...extra }) as ResolvedSelectProps<T, InputValue, OutputValue>

  if (!outcome) {
    return resolve({
      options: options ?? [],
    })
  }

  if (outcome.status === 'success') {
    return resolve({
      loading: rest.loading || outcome.refreshing,
      options: outcome.data,
    })
  }

  if (outcome.status === 'denied') {
    return resolve({
      emptySection: rest.deniedSection ?? (
        <Unavailable reason={outcome.reason} size="sm" variant="plain" />
      ),
      options: [],
    })
  }

  if (outcome.status === 'not_found') {
    return resolve({
      emptySection: rest.notFoundSection ?? (
        <EmptyState
          description={spokenOr(outcome.reason, labels.notFound.reason)}
          icon={<Search />}
          size="sm"
          title={labels.notFound.title}
        />
      ),
      options: [],
    })
  }

  if (outcome.status === 'error') {
    return resolve({
      emptySection: rest.errorSection ?? (
        <EmptyState
          action={
            <Button
              size="md"
              onClick={outcome.retry}
              type="button"
              variant="outline"
            >
              {labels.common.retry}
            </Button>
          }
          size="sm"
          title={labels.select.error}
        />
      ),
      options: [],
    })
  }

  if (outcome.status === 'pending') {
    return resolve({
      loading: true,
      options: [],
    })
  }

  return resolve({
    options: [],
  })
}

/**
 * What `disabledReason` does to a trigger. While loading the spinner is the
 * reason (a field in flight owes no sentence), so the reason waits. A blocked
 * trigger says aria-disabled and keeps its tab stop: a control nobody can
 * reach cannot tell anyone why.
 *
 * No `stable` wrapper: an uncontrolled value lives in this component's state,
 * above the reason's wrapper, so the trigger mounting again on a new reason
 * loses nothing, and DisabledReason hands focus back to it.
 */
function useBlocked(disabledReason: string | undefined, loading?: boolean) {
  const reason = loading ? undefined : disabledReason || undefined
  const blocked = Boolean(reason)

  return {
    blocked,
    blockedProps: blocked
      ? {
          'aria-disabled': true as const,
          'data-blocked': '',
        }
      : {},
    reason,
  }
}

function Select<T, InputValue = string, OutputValue = InputValue>(
  properties: SelectProps<T, InputValue, OutputValue>,
) {
  const resolved = useSelectData(useComponentDefaults('Select', properties))

  if (resolved.mode === 'multiple') {
    return <MultipleSelect {...resolved} />
  }
  if (resolved.searchable || resolved.creatable) {
    return <SingleSearchableSelect {...resolved} />
  }
  return <SinglePrimitiveSelect {...resolved} />
}

function SinglePrimitiveSelect<
  T,
  InputValue = string,
  OutputValue = InputValue,
>({
  options,
  optionLabel,
  optionValue,
  optionGroup,
  renderOption,
  renderValue,
  placeholder = 'Select...',
  emptySection,
  leftSection,
  rightSection,
  infinite,
  disabled,
  disabledReason,
  loading,
  size,
  variant,
  width = 'full',
  value,
  defaultValue,
  onChange,
  clearable = true,
  ariaLabel,
  id,
}: ResolvedSelectProps<T, InputValue, OutputValue> & {
  mode: 'single'
}) {
  const {
    trigger,
    triggerLabel,
    triggerValue,
    popup,
    list,
    groupLabel,
    item,
    itemCheck,
    sentinel,
    empty,
    clearSpace,
    clearTrigger,
    leftSection: leftSectionSlot,
    root,
  } = select({
    size,
    variant,
    width,
  })

  const portalContainer = usePortalContainer()
  const sentinelRef = useInfiniteSentinel(infinite)
  const listRef = useRef<HTMLDivElement>(null)
  const scrollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const startAutoScroll = (direction: 'up' | 'down') => {
    if (scrollIntervalRef.current) {
      clearInterval(scrollIntervalRef.current)
    }
    scrollIntervalRef.current = setInterval(() => {
      if (!listRef.current) {
        return
      }
      listRef.current.scrollTop += direction === 'up' ? -8 : 8
    }, 16)
  }

  const stopAutoScroll = () => {
    if (scrollIntervalRef.current) {
      clearInterval(scrollIntervalRef.current)
      scrollIntervalRef.current = null
    }
  }

  useEffect(
    () => () => {
      if (scrollIntervalRef.current) {
        clearInterval(scrollIntervalRef.current)
      }
    },
    [],
  )

  const isControlled = value !== undefined
  const defaultKey =
    defaultValue !== undefined && defaultValue !== null
      ? toKey(defaultValue as OutputValue)
      : undefined
  const [internalKey, setInternalKey] = useState<string>(defaultKey ?? '')

  const currentKey = isControlled
    ? value !== null
      ? toKey(value as OutputValue)
      : ''
    : internalKey

  const grouped = optionGroup
    ? options.reduce<
        {
          group: string
          items: T[]
        }[]
      >((groups, option) => {
        const groupLabel = getLabel(
          option,
          optionGroup as keyof T | ((option: T) => string),
        )
        const existing = groups.find((group) => group.group === groupLabel)
        if (existing) {
          existing.items.push(option)
        } else {
          groups.push({
            group: groupLabel,
            items: [option],
          })
        }
        return groups
      }, [])
    : [
        {
          group: '',
          items: options,
        },
      ]

  const selectedOption = options.find(
    (option) => toKey(getValue(option, optionValue)) === currentKey,
  )

  const handleClear = () => {
    if (!isControlled) {
      setInternalKey('')
    }
    onChange?.(null)
  }

  const labels = useTuryMessages()
  const triggerRef = useRef<HTMLButtonElement>(null)
  // Form.Field's id, description/error ids and error state, unless given; a
  // floating label stays up over a choice, and rests after a left section.
  const control = useFormFieldControl(
    {
      id,
    },
    {
      floating: {
        filled: Boolean(selectedOption),
        size: size ?? 'md',
      },
    },
  )

  const { blocked, reason, blockedProps } = useBlocked(disabledReason, loading)

  // The trigger's right slot holds one thing: a rightSection wins over it.
  const showClear =
    clearable &&
    !!selectedOption &&
    !disabled &&
    !blocked &&
    !loading &&
    !rightSection

  return (
    <SelectPrimitive.Root
      onValueChange={(key: string | null) => {
        if (!isControlled) {
          setInternalKey(key ?? '')
        }
        const option = key
          ? options.find(
              (option) => toKey(getValue(option, optionValue)) === key,
            )
          : undefined
        onChange?.(option ? getValue(option, optionValue) : null)
      }}
      // A blocked select refuses to open and to pick by typing on the closed
      // trigger, and keeps its focus: Base UI's readOnly does exactly that.
      readOnly={blocked}
      value={currentKey || null}
    >
      <DisabledReason
        display={width === 'full' ? 'block' : 'inline'}
        reason={reason}
      >
        {(a11y) => (
          <div
            className={root()}
            {...axes(select, {
              size,
              variant,
            })}
            data-label-floating={control.labelFloating ? '' : undefined}
            data-testid="select-root"
            style={selectFloatingStyle(
              control.labelFloating,
              size,
              Boolean(leftSection),
            )}
          >
            <SelectPrimitive.Trigger
              {...a11y}
              {...blockedProps}
              aria-busy={loading}
              aria-describedby={describedBy(
                control.describedBy,
                a11y['aria-describedby'],
              )}
              aria-invalid={control.invalid}
              aria-label={ariaLabel}
              className={trigger()}
              data-testid="select-trigger"
              data-width={width}
              style={leftSectionPadding(Boolean(leftSection))}
              // A reason wins over disabled: the trigger must stay focusable to
              // tell anyone why.
              disabled={(disabled || loading) && !blocked}
              id={control.id}
              ref={triggerRef}
            >
              {leftSection && (
                <span
                  className={leftSectionSlot()}
                  style={{
                    width: DEFAULT_SECTION_WIDTH,
                  }}
                >
                  {leftSection}
                </span>
              )}
              <span
                className={triggerValue({
                  floating: control.labelFloating,
                })}
                data-testid="select-value"
              >
                {selectedOption ? (
                  <span className={triggerLabel()}>
                    {renderValue
                      ? renderValue(selectedOption)
                      : getLabel(selectedOption, optionLabel)}
                  </span>
                ) : (
                  <span className="select-placeholder min-w-0 truncate text-muted-foreground">
                    {/* A resting floating label stands in for it. */}
                    {!control.labelResting && placeholder}
                  </span>
                )}
              </span>
              {loading ? (
                <Loader decorative size="sm" />
              ) : rightSection ? (
                <span className="select-right-section shrink-0">
                  {rightSection}
                </span>
              ) : showClear ? (
                <span aria-hidden className={clearSpace()} />
              ) : (
                <SelectPrimitive.Icon
                  render={
                    <ChevronDown className="select-trigger-icon size-4 text-muted-foreground" />
                  }
                />
              )}
            </SelectPrimitive.Trigger>
            {showClear && (
              <button
                aria-label={labels.common.clear}
                className={clearTrigger()}
                data-testid="select-clear"
                onClick={() => {
                  handleClear()
                  triggerRef.current?.focus()
                }}
                type="button"
              >
                <X size={14} />
              </button>
            )}
            {control.floatingLabel}
          </div>
        )}
      </DisabledReason>
      <SelectPrimitive.Portal container={portalContainer}>
        <SelectPrimitive.Positioner
          alignItemWithTrigger={false}
          className="select-positioner isolate z-50"
          sideOffset={SELECT_POPUP_OFFSET}
        >
          <SelectPrimitive.Popup className={popup()} data-testid="select-popup">
            <SelectPrimitive.ScrollUpArrow
              className="select-scroll-up-arrow absolute inset-x-0 top-0 z-10 flex items-center justify-center bg-popover py-1"
              onMouseEnter={() => startAutoScroll('up')}
              onMouseLeave={stopAutoScroll}
            >
              <ChevronUp className="select-scroll-up-icon size-4" />
            </SelectPrimitive.ScrollUpArrow>
            <SelectPrimitive.List
              className={list()}
              data-testid="select-list"
              ref={listRef}
            >
              {options.length === 0 && (
                <div className={empty()} data-testid="select-empty">
                  <SelectEmpty emptySection={emptySection} />
                </div>
              )}
              {grouped.map(({ group, items }) => (
                <SelectPrimitive.Group key={group || '__default'}>
                  {group && (
                    <SelectPrimitive.GroupLabel
                      className={groupLabel()}
                      data-testid="select-group-label"
                    >
                      {group}
                    </SelectPrimitive.GroupLabel>
                  )}
                  {items.map((option) => {
                    const key = toKey(getValue(option, optionValue))
                    const label = getLabel(option, optionLabel)
                    const isCurrent = key === currentKey && key !== ''
                    return (
                      <SelectPrimitive.Item
                        className={item()}
                        data-current={isCurrent || undefined}
                        data-testid="select-item"
                        key={key}
                        value={key}
                      >
                        <SelectPrimitive.ItemText>
                          {renderOption ? renderOption(option) : label}
                        </SelectPrimitive.ItemText>
                        {isCurrent && (
                          <span
                            className={itemCheck()}
                            data-testid="select-item-check"
                          >
                            <Check className="select-item-check-icon size-3.5" />
                          </span>
                        )}
                      </SelectPrimitive.Item>
                    )
                  })}
                </SelectPrimitive.Group>
              ))}
              {infinite?.hasMore && !infinite.error && (
                <div
                  className={sentinel()}
                  data-testid="select-sentinel"
                  ref={sentinelRef}
                />
              )}
              {infinite?.loadingMore && (
                <SelectLoadingMore text={infinite.loadingMoreText} />
              )}
              {infinite?.error && infinite.errorSection && (
                <div
                  className="select-load-more-error px-2 py-2 text-center text-muted-foreground text-sm"
                  data-testid="select-load-more-error"
                >
                  {infinite.errorSection}
                </div>
              )}
            </SelectPrimitive.List>
            <SelectPrimitive.ScrollDownArrow
              className="select-scroll-down-arrow absolute inset-x-0 bottom-0 z-10 flex items-center justify-center bg-popover py-1"
              onMouseEnter={() => startAutoScroll('down')}
              onMouseLeave={stopAutoScroll}
            >
              <ChevronDown className="select-scroll-down-icon size-4" />
            </SelectPrimitive.ScrollDownArrow>
          </SelectPrimitive.Popup>
        </SelectPrimitive.Positioner>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  )
}

function SingleSearchableSelect<
  T,
  InputValue = string,
  OutputValue = InputValue,
>({
  options,
  optionLabel,
  optionValue,
  optionGroup,
  renderOption,
  renderValue,
  creatable,
  creatableOptions,
  placeholder = 'Select...',
  searchPlaceholder = 'Search...',
  searchValue,
  emptySection,
  leftSection,
  rightSection,
  onSearchChange,
  debounce,
  infinite,
  disabled,
  disabledReason,
  loading,
  size,
  variant,
  width = 'full',
  value,
  defaultValue,
  onChange,
  clearable = true,
  ariaLabel,
  id,
}: ResolvedSelectProps<T, InputValue, OutputValue> & {
  mode: 'single'
}) {
  const {
    trigger,
    triggerLabel,
    triggerValue,
    popup,
    search,
    searchInput,
    list,
    groupLabel,
    item,
    itemCheck,
    sentinel,
    empty,
    clearSpace,
    clearTrigger,
    create,
    createLabel,
    leftSection: leftSectionSlot,
    root,
  } = select({
    size,
    variant,
    width,
  })

  const labels = useTuryMessages()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const isSearchControlled = searchValue !== undefined
  const currentQuery = isSearchControlled ? searchValue : query
  const portalContainer = usePortalContainer()
  const sentinelRef = useInfiniteSentinel(infinite)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const optionRefs = useRef<(HTMLDivElement | null)[]>([])
  const listboxId = useId()
  const handleSearchChange = useSearchChange(onSearchChange, debounce)

  const isControlled = value !== undefined
  const defaultKey =
    defaultValue !== undefined && defaultValue !== null
      ? toKey(defaultValue as OutputValue)
      : undefined
  const [internalKey, setInternalKey] = useState<string>(defaultKey ?? '')

  const currentKey = isControlled
    ? value !== null
      ? toKey(value as OutputValue)
      : ''
    : internalKey

  const handleSelect = (key: string, option: T) => {
    if (!isControlled) {
      setInternalKey(key)
    }
    onChange?.(getValue(option, optionValue))
    setOpen(false)
  }

  const filteredOptions =
    currentQuery && !onSearchChange
      ? options.filter((option) =>
          searchText(getLabel(option, optionLabel)).includes(
            searchText(currentQuery),
          ),
        )
      : options

  const creator = useCreatable({
    creatable,
    creatableOptions,
    labelOf: (option: T) => getLabel(option, optionLabel),
    onCreated: () => {
      setActiveIndex(-1)
      if (!isSearchControlled) {
        setQuery('')
      }
      handleSearchChange('')
    },
    options,
    query: currentQuery,
  })

  const createRow = creator.offered ? (
    <SelectCreateRow
      className={create()}
      creating={creator.creating}
      key="__create"
      labelClassName={createLabel()}
      onCreate={() => void creator.create()}
      query={creator.query}
      text={creatableOptions?.label ?? labels.select.create}
    />
  ) : null

  const grouped = optionGroup
    ? filteredOptions.reduce<
        {
          group: string
          items: T[]
        }[]
      >((groups, option) => {
        const groupLabel = getLabel(
          option,
          optionGroup as keyof T | ((option: T) => string),
        )
        const existing = groups.find((group) => group.group === groupLabel)
        if (existing) {
          existing.items.push(option)
        } else {
          groups.push({
            group: groupLabel,
            items: [option],
          })
        }
        return groups
      }, [])
    : [
        {
          group: '',
          items: filteredOptions,
        },
      ]

  useEffect(() => {
    if (!open) {
      setActiveIndex(-1)
      if (!isSearchControlled) {
        setQuery('')
      }
    }
  }, [isSearchControlled, open])

  const groupOffsets = grouped.reduce<number[]>((offsets, _group, index) => {
    offsets.push(
      index === 0 ? 0 : offsets[index - 1] + grouped[index - 1].items.length,
    )
    return offsets
  }, [])

  const focusOption = (index: number) => {
    setActiveIndex(index)
    optionRefs.current[index]?.focus()
  }

  const moveActive = (delta: number) => {
    const count = filteredOptions.length
    if (count === 0) {
      return
    }
    if (activeIndex < 0) {
      focusOption(delta > 0 ? 0 : count - 1)
      return
    }
    focusOption((activeIndex + delta + count) % count)
  }

  const handleListKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      moveActive(1)
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      moveActive(-1)
      return
    }
    if (event.key === 'Home' && filteredOptions.length > 0) {
      event.preventDefault()
      focusOption(0)
      return
    }
    if (event.key === 'End' && filteredOptions.length > 0) {
      event.preventDefault()
      focusOption(filteredOptions.length - 1)
      return
    }
    if (event.key === 'Escape') {
      setOpen(false)
    }
  }

  const selectedOption = options.find(
    (option) => toKey(getValue(option, optionValue)) === currentKey,
  )

  const handleClear = () => {
    if (!isControlled) {
      setInternalKey('')
    }
    onChange?.(null)
  }

  const triggerRef = useRef<HTMLButtonElement>(null)
  // Form.Field's id, description/error ids and error state, unless given; a
  // floating label stays up over a choice, and rests after a left section.
  const control = useFormFieldControl(
    {
      id,
    },
    {
      floating: {
        filled: Boolean(selectedOption),
        size: size ?? 'md',
      },
    },
  )

  const { blocked, reason, blockedProps } = useBlocked(disabledReason, loading)

  // The trigger's right slot holds one thing: a rightSection wins over it.
  const showClear =
    clearable &&
    !!selectedOption &&
    !disabled &&
    !blocked &&
    !loading &&
    !rightSection

  return (
    <Popover.Root
      // A blocked select never opens; its trigger keeps focus and says why.
      onOpenChange={(next) => setOpen(blocked ? false : next)}
      open={open}
    >
      <DisabledReason
        display={width === 'full' ? 'block' : 'inline'}
        reason={reason}
      >
        {(a11y) => (
          <div
            className={root()}
            {...axes(select, {
              size,
              variant,
            })}
            data-label-floating={control.labelFloating ? '' : undefined}
            data-testid="select-root"
            style={selectFloatingStyle(
              control.labelFloating,
              size,
              Boolean(leftSection),
            )}
          >
            <Popover.Trigger
              {...a11y}
              {...blockedProps}
              aria-busy={loading}
              aria-describedby={describedBy(
                control.describedBy,
                a11y['aria-describedby'],
              )}
              aria-invalid={control.invalid}
              aria-label={ariaLabel}
              aria-controls={open ? listboxId : undefined}
              className={trigger()}
              data-testid="select-trigger"
              data-width={width}
              style={leftSectionPadding(Boolean(leftSection))}
              // A reason wins over disabled: the trigger must stay focusable to
              // tell anyone why.
              disabled={(disabled || loading) && !blocked}
              id={control.id}
              ref={triggerRef}
              role="combobox"
            >
              {leftSection && (
                <span
                  className={leftSectionSlot()}
                  style={{
                    width: DEFAULT_SECTION_WIDTH,
                  }}
                >
                  {leftSection}
                </span>
              )}
              <span
                className={triggerValue({
                  floating: control.labelFloating,
                })}
                data-testid="select-value"
              >
                {selectedOption ? (
                  <span className={triggerLabel()}>
                    {renderValue
                      ? renderValue(selectedOption)
                      : getLabel(selectedOption, optionLabel)}
                  </span>
                ) : (
                  <span className="select-placeholder min-w-0 truncate text-muted-foreground">
                    {/* A resting floating label stands in for it. */}
                    {!control.labelResting && placeholder}
                  </span>
                )}
              </span>
              {loading ? (
                <Loader decorative size="sm" />
              ) : rightSection ? (
                <span className="select-right-section shrink-0">
                  {rightSection}
                </span>
              ) : showClear ? (
                <span aria-hidden className={clearSpace()} />
              ) : (
                <ChevronDown className="select-trigger-icon size-4 shrink-0 text-muted-foreground" />
              )}
            </Popover.Trigger>
            {showClear && (
              <button
                aria-label={labels.common.clear}
                className={clearTrigger()}
                data-testid="select-clear"
                onClick={() => {
                  handleClear()
                  triggerRef.current?.focus()
                }}
                type="button"
              >
                <X size={14} />
              </button>
            )}
            {control.floatingLabel}
          </div>
        )}
      </DisabledReason>
      <Popover.Portal container={portalContainer}>
        <Popover.Positioner
          className="select-positioner isolate z-50"
          sideOffset={SELECT_POPUP_OFFSET}
        >
          <Popover.Popup
            className={popup()}
            data-testid="select-popup"
            initialFocus={searchInputRef}
          >
            <div className={search()} data-testid="select-search">
              <Search className="select-search-icon mr-2 size-4 shrink-0 text-muted-foreground" />
              <input
                className={searchInput()}
                data-testid="select-search-input"
                onChange={(event) => {
                  setActiveIndex(-1)
                  if (!isSearchControlled) {
                    setQuery(event.target.value)
                  }
                  handleSearchChange(event.target.value)
                }}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                    handleListKeyDown(event)
                  }
                }}
                placeholder={searchPlaceholder}
                ref={searchInputRef}
                value={currentQuery}
              />
            </div>
            <div
              className={list()}
              data-testid="select-list"
              id={listboxId}
              role="listbox"
            >
              {creator.position === 'top' ? createRow : null}
              {filteredOptions.length === 0 && !creator.offered && (
                <div className={empty()} data-testid="select-empty">
                  <SelectEmpty emptySection={emptySection} />
                </div>
              )}
              {grouped.map(({ group, items }, groupIndex) => (
                <div key={group || '__default'} role="presentation">
                  {group && (
                    <div
                      className={groupLabel()}
                      data-testid="select-group-label"
                    >
                      {group}
                    </div>
                  )}
                  {items.map((option, itemIndex) => {
                    const key = toKey(getValue(option, optionValue))
                    const label = getLabel(option, optionLabel)
                    const selected = key === currentKey
                    const index = groupOffsets[groupIndex] + itemIndex
                    return (
                      <div
                        aria-selected={selected}
                        className={item()}
                        data-selected={selected || undefined}
                        data-testid="select-item"
                        key={key}
                        onClick={() => handleSelect(key, option)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault()
                            handleSelect(key, option)
                            return
                          }
                          handleListKeyDown(event)
                        }}
                        ref={(node) => {
                          optionRefs.current[index] = node
                        }}
                        role="option"
                        tabIndex={
                          index === (activeIndex < 0 ? 0 : activeIndex) ? 0 : -1
                        }
                      >
                        <span className="select-item-label flex flex-1 items-center gap-2">
                          {renderOption ? renderOption(option) : label}
                        </span>
                        {selected && (
                          <span
                            className={itemCheck()}
                            data-testid="select-item-check"
                          >
                            <Check className="select-item-check-icon size-3.5" />
                          </span>
                        )}
                      </div>
                    )
                  })}
                </div>
              ))}
              {creator.position === 'bottom' ? createRow : null}
              {infinite?.hasMore && !infinite.error && (
                <div
                  className={sentinel()}
                  data-testid="select-sentinel"
                  ref={sentinelRef}
                />
              )}
              {infinite?.loadingMore && (
                <SelectLoadingMore text={infinite.loadingMoreText} />
              )}
              {infinite?.error && infinite.errorSection && (
                <div
                  className="select-load-more-error px-2 py-2 text-center text-muted-foreground text-sm"
                  data-testid="select-load-more-error"
                >
                  {infinite.errorSection}
                </div>
              )}
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}

function MultipleSelect<T, InputValue = string, OutputValue = InputValue>({
  options,
  optionLabel,
  optionValue,
  optionGroup,
  renderOption,
  renderValue,
  creatable,
  creatableOptions,
  placeholder = 'Select...',
  searchable,
  searchPlaceholder = 'Search...',
  searchValue,
  emptySection,
  leftSection,
  rightSection,
  onSearchChange,
  debounce,
  infinite,
  disabled,
  disabledReason,
  loading,
  size,
  variant,
  width = 'full',
  value,
  defaultValue,
  onChange,
  clearable = true,
  ariaLabel,
  id,
}: ResolvedSelectProps<T, InputValue, OutputValue> & {
  mode: 'multiple'
}) {
  const {
    trigger,
    triggerValue,
    popup,
    search,
    searchInput,
    list,
    groupLabel,
    multipleItem,
    checkbox,
    sentinel,
    empty,
    clearSpace,
    clearTrigger,
    create,
    createLabel,
    leftSection: leftSectionSlot,
    root,
  } = select({
    size,
    variant,
    width,
  })

  const labels = useTuryMessages()
  const isControlled = value !== undefined
  const [internalValues, setInternalValues] = useState<string[]>(
    (defaultValue as unknown as InputValue[] | undefined)?.map((inputValue) =>
      toKey(inputValue as unknown as OutputValue),
    ) ?? [],
  )
  const portalContainer = usePortalContainer()
  const sentinelRef = useInfiniteSentinel(infinite)
  const listboxId = useId()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const isSearchControlled = searchValue !== undefined
  const currentQuery = isSearchControlled ? searchValue : query
  const handleSearchChange = useSearchChange(onSearchChange, debounce)

  const selectedKeys: string[] = isControlled
    ? ((value as unknown as InputValue[]) ?? []).map((inputValue) =>
        toKey(inputValue as unknown as OutputValue),
      )
    : internalValues

  const toggle = (key: string, _option: T) => {
    const isSelected = selectedKeys.includes(key)
    const next = isSelected
      ? selectedKeys.filter((selectedKey) => selectedKey !== key)
      : [...selectedKeys, key]
    if (!isControlled) {
      setInternalValues(next)
    }
    const nextOptions = options.filter((option) =>
      next.includes(toKey(getValue(option, optionValue))),
    )
    onChange?.(
      nextOptions.map((option) =>
        getValue(option, optionValue),
      ) as unknown as OutputValue[],
    )
  }

  const searching = Boolean(searchable || creatable)

  const filteredOptions =
    searching && currentQuery && !onSearchChange
      ? options.filter((option) =>
          searchText(getLabel(option, optionLabel)).includes(
            searchText(currentQuery),
          ),
        )
      : options

  const creator = useCreatable({
    creatable,
    creatableOptions,
    labelOf: (option: T) => getLabel(option, optionLabel),
    onCreated: () => {
      if (!isSearchControlled) {
        setQuery('')
      }
      handleSearchChange('')
    },
    options,
    query: currentQuery,
  })

  const createRow = creator.offered ? (
    <SelectCreateRow
      className={create()}
      creating={creator.creating}
      key="__create"
      labelClassName={createLabel()}
      onCreate={() => void creator.create()}
      query={creator.query}
      text={creatableOptions?.label ?? labels.select.create}
    />
  ) : null

  const grouped = optionGroup
    ? filteredOptions.reduce<
        {
          group: string
          items: T[]
        }[]
      >((groups, option) => {
        const groupLabel = getLabel(
          option,
          optionGroup as keyof T | ((option: T) => string),
        )
        const existing = groups.find((group) => group.group === groupLabel)
        if (existing) {
          existing.items.push(option)
        } else {
          groups.push({
            group: groupLabel,
            items: [option],
          })
        }
        return groups
      }, [])
    : [
        {
          group: '',
          items: filteredOptions,
        },
      ]

  const selectedOptions = options.filter((option) =>
    selectedKeys.includes(toKey(getValue(option, optionValue))),
  )
  const visibleBadges = selectedOptions.slice(0, 2)
  const overflowCount = selectedOptions.length - visibleBadges.length

  const handleClear = () => {
    if (!isControlled) {
      setInternalValues([])
    }
    onChange?.([] as unknown as OutputValue[])
  }

  const triggerRef = useRef<HTMLButtonElement>(null)
  // Form.Field's id, description/error ids and error state, unless given; a
  // floating label stays up over a choice, and rests after a left section.
  const control = useFormFieldControl(
    {
      id,
    },
    {
      floating: {
        filled: selectedOptions.length > 0,
        size: size ?? 'md',
      },
    },
  )

  const { blocked, reason, blockedProps } = useBlocked(disabledReason, loading)

  // The trigger's right slot holds one thing: a rightSection wins over it.
  const showClear =
    clearable &&
    selectedOptions.length > 0 &&
    !disabled &&
    !blocked &&
    !loading &&
    !rightSection

  return (
    <Popover.Root
      // A blocked select never opens; its trigger keeps focus and says why.
      onOpenChange={(next) => setOpen(blocked ? false : next)}
      open={open}
    >
      <DisabledReason
        display={width === 'full' ? 'block' : 'inline'}
        reason={reason}
      >
        {(a11y) => (
          <div
            className={root()}
            {...axes(select, {
              size,
              variant,
            })}
            data-label-floating={control.labelFloating ? '' : undefined}
            data-testid="select-root"
            style={selectFloatingStyle(
              control.labelFloating,
              size,
              Boolean(leftSection),
            )}
          >
            <Popover.Trigger
              {...a11y}
              {...blockedProps}
              aria-busy={loading}
              aria-describedby={describedBy(
                control.describedBy,
                a11y['aria-describedby'],
              )}
              aria-invalid={control.invalid}
              aria-label={ariaLabel}
              aria-controls={open ? listboxId : undefined}
              className={trigger()}
              data-testid="select-trigger"
              data-width={width}
              style={leftSectionPadding(Boolean(leftSection))}
              // A reason wins over disabled: the trigger must stay focusable to
              // tell anyone why.
              disabled={(disabled || loading) && !blocked}
              id={control.id}
              ref={triggerRef}
              role="combobox"
            >
              {leftSection && (
                <span
                  className={leftSectionSlot()}
                  style={{
                    width: DEFAULT_SECTION_WIDTH,
                  }}
                >
                  {leftSection}
                </span>
              )}
              <span
                className={triggerValue({
                  floating: control.labelFloating,
                })}
                data-testid="select-value"
              >
                {selectedOptions.length === 0 ? (
                  <span className="select-placeholder min-w-0 truncate text-muted-foreground">
                    {/* A resting floating label stands in for it. */}
                    {!control.labelResting && placeholder}
                  </span>
                ) : (
                  <>
                    {visibleBadges.map((option) => {
                      const key = toKey(getValue(option, optionValue))
                      return (
                        <Badge key={key} variant="secondary">
                          {renderValue
                            ? renderValue(option)
                            : getLabel(option, optionLabel)}
                          {/*
                        A pointer shortcut, not a control: a button here would
                        sit inside the trigger button. Hidden from assistive
                        tech and the tab order — the listbox, where the option
                        is announced as selected, is where the keyboard
                        removes it.
                      */}
                          <span
                            aria-hidden
                            className="select-value-remove pointer-events-auto ml-1 cursor-pointer rounded-full opacity-60 hover:opacity-100"
                            data-testid="select-value-remove"
                            onClick={(event) => {
                              event.preventDefault()
                              event.stopPropagation()
                              if (!blocked) {
                                toggle(key, option)
                              }
                            }}
                            onPointerDown={(event) => event.stopPropagation()}
                          >
                            <X size={10} />
                          </span>
                        </Badge>
                      )
                    })}
                    {overflowCount > 0 && (
                      <span className="select-value-overflow shrink-0 text-muted-foreground text-xs">
                        +{overflowCount}
                      </span>
                    )}
                  </>
                )}
              </span>
              {loading ? (
                <Loader decorative size="sm" />
              ) : rightSection ? (
                <span className="select-right-section shrink-0">
                  {rightSection}
                </span>
              ) : showClear ? (
                <span aria-hidden className={clearSpace()} />
              ) : (
                <ChevronDown className="select-trigger-icon size-4 shrink-0 text-muted-foreground" />
              )}
            </Popover.Trigger>
            {showClear && (
              <button
                aria-label={labels.common.clear}
                className={clearTrigger()}
                data-testid="select-clear"
                onClick={() => {
                  handleClear()
                  triggerRef.current?.focus()
                }}
                type="button"
              >
                <X size={14} />
              </button>
            )}
            {control.floatingLabel}
          </div>
        )}
      </DisabledReason>
      <Popover.Portal container={portalContainer}>
        <Popover.Positioner
          className="select-positioner isolate z-50"
          sideOffset={SELECT_POPUP_OFFSET}
        >
          <Popover.Popup className={popup()} data-testid="select-popup">
            {searching && (
              <div className={search()} data-testid="select-search">
                <Search className="select-search-icon mr-2 size-4 shrink-0 text-muted-foreground" />
                <input
                  className={searchInput()}
                  data-testid="select-search-input"
                  onChange={(event) => {
                    if (!isSearchControlled) {
                      setQuery(event.target.value)
                    }
                    handleSearchChange(event.target.value)
                  }}
                  placeholder={searchPlaceholder}
                  value={currentQuery}
                />
              </div>
            )}
            <div
              aria-multiselectable
              className={list()}
              data-testid="select-list"
              id={listboxId}
              role="listbox"
            >
              {creator.position === 'top' ? createRow : null}
              {filteredOptions.length === 0 && !creator.offered && (
                <div className={empty()} data-testid="select-empty">
                  <SelectEmpty emptySection={emptySection} />
                </div>
              )}
              {grouped.map(({ group, items }) => (
                <div key={group || '__default'} role="presentation">
                  {group && (
                    <div
                      className={groupLabel()}
                      data-testid="select-group-label"
                    >
                      {group}
                    </div>
                  )}
                  {items.map((option) => {
                    const key = toKey(getValue(option, optionValue))
                    const label = getLabel(option, optionLabel)
                    const checked = selectedKeys.includes(key)
                    return (
                      <div
                        aria-selected={checked}
                        className={multipleItem()}
                        data-testid="select-item"
                        key={key}
                        onClick={() => toggle(key, option)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault()
                            toggle(key, option)
                          }
                        }}
                        role="option"
                        tabIndex={0}
                      >
                        <span
                          className={checkbox()}
                          data-checked={checked || undefined}
                          data-testid="select-checkbox"
                        >
                          {checked && <Check size={10} />}
                        </span>
                        {renderOption ? renderOption(option) : label}
                      </div>
                    )
                  })}
                </div>
              ))}
              {creator.position === 'bottom' ? createRow : null}
              {infinite?.hasMore && !infinite.error && (
                <div
                  className={sentinel()}
                  data-testid="select-sentinel"
                  ref={sentinelRef}
                />
              )}
              {infinite?.loadingMore && (
                <SelectLoadingMore text={infinite.loadingMoreText} />
              )}
              {infinite?.error && infinite.errorSection && (
                <div
                  className="select-load-more-error px-2 py-2 text-center text-muted-foreground text-sm"
                  data-testid="select-load-more-error"
                >
                  {infinite.errorSection}
                </div>
              )}
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}

export { Select }

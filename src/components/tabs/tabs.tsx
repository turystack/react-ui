import { Tabs as TabsPrimitive } from '@base-ui/react/tabs'
import {
  createContext,
  type PropsWithChildren,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { tv } from 'tailwind-variants'
import { useComponentDefaults } from '@/components/component-defaults-provider'
import { DisabledReason } from '@/components/tooltip/tooltip.composed'
import type {
  TabsContentProps,
  TabsJustify,
  TabsListProps,
  TabsOrientation,
  TabsProps,
  TabsTriggerProps,
  TabsVariant,
} from './tabs.types'

type TabsContextValue = {
  block: boolean
  justify: TabsJustify
  justified: boolean
  orientation: TabsOrientation
  variant: TabsVariant
}

const TabsContext = createContext<TabsContextValue>({
  block: false,
  justify: 'start',
  justified: true,
  orientation: 'horizontal',
  variant: 'line',
})

const tabs = tv({
  compoundVariants: [
    {
      block: true,
      class: {
        list: 'w-full',
      },
      justified: false,
    },
    {
      class: {
        list: 'border-r border-b-0',
        trigger: '-mr-px mb-0 border-r-2 border-b-0',
      },
      orientation: 'vertical',
      variant: 'line',
    },
    {
      class: {
        list: 'h-fit',
      },
      orientation: 'vertical',
      variant: 'pill',
    },
    // Equal columns, whatever sits in them. `flex-1` shares the free space
    // from each item's padding, so a blocked trigger — whose flex item is its
    // padding-less wrapper — came out 24px narrower than the tabs beside it.
    {
      // Equal shares while every trigger fits; never narrower than its own
      // label and count (`auto-cols-fr` lets a share fall to zero and the
      // triggers overlap), so a row that does not fit scrolls instead.
      class: {
        list: 'grid auto-cols-[minmax(max-content,1fr)] grid-flow-col',
      },
      justified: true,
      orientation: 'horizontal',
    },
    // A rail that fills its width needs a root that does. In block flow the
    // root is full width already; as a flex item — the only child of a
    // Layout.Header, a cell of a toolbar — it shrank to its content, so a
    // justified or block rail spanned the tabs and not the bar.
    {
      class: {
        root: 'w-full min-w-0',
      },
      justified: true,
      orientation: 'horizontal',
    },
    {
      block: true,
      class: {
        root: 'w-full min-w-0',
      },
      orientation: 'horizontal',
    },
  ],
  defaultVariants: {
    block: false,
    justified: true,
    orientation: 'horizontal',
    variant: 'line',
  },
  slots: {
    content: 'tabs-content flex-1 text-sm outline-none',
    list: 'tabs-list flex items-center justify-center text-muted-foreground',
    // The horizontal rail scrolls instead of clipping: `min-w-min` on the list
    // keeps every label and count whole, this box scrolls what does not fit.
    // The padding and its cancelling margin leave room for the focus ring and
    // a coarse pointer's hit area, which a scroll box would otherwise clip.
    listViewport: [
      'tabs-list-viewport -m-1 min-w-0 overflow-x-auto overflow-y-hidden overscroll-x-contain p-1',
      'pointer-coarse:-my-1.5 pointer-coarse:py-1.5',
      '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
      'data-[overflow=start]:[mask-image:linear-gradient(to_right,transparent,black_2rem)]',
      'data-[overflow=end]:[mask-image:linear-gradient(to_left,transparent,black_2rem)]',
      'data-[overflow=both]:[mask-image:linear-gradient(to_right,transparent,black_2rem,black_calc(100%-2rem),transparent)]',
    ],
    root: 'tabs-root flex gap-4',
    // The tab's own count, quiet beside the label; it takes the trigger's
    // colour on the active tab so it reads as part of it.
    triggerCount:
      'tabs-trigger-count inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-muted px-1.5 font-medium text-muted-foreground text-xs tabular-nums [[data-active]_&]:text-foreground',
    trigger:
      'tabs-trigger relative inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap font-medium text-muted-foreground text-sm outline-none transition-all hover:text-foreground focus-visible:border-ring focus-visible:outline-1 focus-visible:outline-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 data-disabled:pointer-events-none data-active:text-foreground data-disabled:opacity-50 dark:text-muted-foreground dark:data-active:text-foreground dark:hover:text-foreground [&_svg:not([class*=size-])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0',
  },
  variants: {
    block: {
      true: {
        list: 'w-full',
      },
    },
    justify: {
      between: {
        list: 'justify-between',
      },
      center: {
        list: 'justify-center',
      },
      start: {
        list: 'justify-start',
      },
    },
    justified: {
      false: {
        list: 'w-fit',
      },
      true: {
        // A blocked trigger sits in a disabled-reason wrapper, which is then
        // the flex item; it has to stretch like the triggers beside it.
        list: 'w-full *:data-[slot=disabled-reason]:flex-1',
        trigger: 'flex-1',
      },
    },
    orientation: {
      horizontal: {
        list: 'min-w-min flex-row',
        root: 'min-w-0 flex-col',
      },
      vertical: {
        list: 'h-fit flex-col items-stretch',
        root: 'flex-row',
        trigger: 'w-full justify-start',
      },
    },
    variant: {
      line: {
        list: 'border-border border-b bg-transparent',
        trigger:
          '-mb-px h-10 rounded-none border-transparent border-b-2 px-3 py-2 data-active:border-primary',
      },
      pill: {
        list: 'h-8 rounded-lg bg-muted p-0.75',
        trigger:
          'h-[calc(100%-1px)] rounded-md border border-transparent px-1.5 py-0.5 text-foreground/60 data-active:bg-background data-active:shadow-sm dark:data-active:border-input dark:data-active:bg-input/30',
      },
    },
  },
})

function TabsRoot(tabsProperties: PropsWithChildren<TabsProps>) {
  const {
    block = false,
    justify = 'start',
    orientation = 'horizontal',
    variant = 'line',
    justified = true,
    value,
    defaultValue,
    onChange,
    children,
  } = useComponentDefaults('Tabs', tabsProperties)
  const { root } = tabs({
    block,
    justified: block ? false : justified,
    orientation,
  })

  return (
    <TabsContext.Provider
      value={{
        block,
        justified: block ? false : justified,
        justify,
        orientation,
        variant,
      }}
    >
      <TabsPrimitive.Root
        className={root()}
        data-testid="tabs-root"
        data-variant={variant}
        defaultValue={defaultValue}
        onValueChange={
          onChange ? (nextValue) => onChange(nextValue as string) : undefined
        }
        orientation={orientation}
        value={value}
      >
        {children}
      </TabsPrimitive.Root>
    </TabsContext.Provider>
  )
}

type TabsOverflow = 'both' | 'end' | 'none' | 'start'

/** Room the edge fade takes; a tab revealed stops clear of it. */
const FADE_WIDTH = 32

function overflowOf(viewport: HTMLElement): TabsOverflow {
  const hidden = viewport.scrollWidth - viewport.clientWidth
  const scrolled = Math.abs(viewport.scrollLeft)
  const before = scrolled > 1
  const after = scrolled < hidden - 1

  if (before && after) {
    return 'both'
  }

  if (before) {
    return 'start'
  }

  return after ? 'end' : 'none'
}

/** Scrolls the rail just enough to show the active tab clear of the fade. */
function revealActiveTab(viewport: HTMLElement) {
  const tab = viewport.querySelector<HTMLElement>('[role="tab"][data-active]')

  if (!tab) {
    return
  }

  const box = viewport.getBoundingClientRect()
  const target = tab.getBoundingClientRect()
  const fade = viewport.scrollWidth > viewport.clientWidth ? FADE_WIDTH : 0

  if (target.left < box.left + fade) {
    viewport.scrollLeft -= box.left + fade - target.left
  } else if (target.right > box.right - fade) {
    viewport.scrollLeft += target.right - (box.right - fade)
  }
}

/**
 * The horizontal rail's scroll box: it says which edges hide tabs (for the
 * fade), brings the active tab into view whenever it changes, and turns a
 * vertical wheel into horizontal scroll, since a mouse has no other way in.
 */
function useRailOverflow(enabled: boolean) {
  const viewportRef = useRef<HTMLDivElement | null>(null)
  const [overflow, setOverflow] = useState<TabsOverflow>('none')

  useLayoutEffect(() => {
    const viewport = viewportRef.current

    if (!(enabled && viewport)) {
      return
    }

    const measure = () => setOverflow(overflowOf(viewport))
    const reveal = () => {
      revealActiveTab(viewport)
      measure()
    }
    const scrollByWheel = (event: WheelEvent) => {
      const hidden = viewport.scrollWidth - viewport.clientWidth
      const vertical = Math.abs(event.deltaY) > Math.abs(event.deltaX)

      if (hidden <= 0 || !vertical || event.ctrlKey) {
        return
      }

      const before = viewport.scrollLeft
      viewport.scrollLeft += event.deltaY

      if (viewport.scrollLeft !== before) {
        event.preventDefault()
      }
    }

    reveal()

    const resize = new ResizeObserver(reveal)
    resize.observe(viewport)
    if (viewport.firstElementChild) {
      resize.observe(viewport.firstElementChild)
    }

    const activation = new MutationObserver(reveal)
    activation.observe(viewport, {
      attributeFilter: ['data-active'],
      attributes: true,
      subtree: true,
    })

    viewport.addEventListener('scroll', measure, {
      passive: true,
    })
    viewport.addEventListener('wheel', scrollByWheel, {
      passive: false,
    })

    return () => {
      resize.disconnect()
      activation.disconnect()
      viewport.removeEventListener('scroll', measure)
      viewport.removeEventListener('wheel', scrollByWheel)
    }
  }, [enabled])

  return {
    overflow,
    viewportRef,
  }
}

function TabsList({
  ariaLabel,
  block,
  justified,
  justify,
  variant,
  children,
}: PropsWithChildren<TabsListProps>) {
  const context = useContext(TabsContext)
  const resolvedBlock = block ?? context.block
  const resolvedJustified = resolvedBlock
    ? false
    : (justified ?? context.justified)
  const resolvedVariant = variant ?? context.variant
  const resolvedJustify = justify ?? context.justify
  const { list, listViewport } = tabs({
    block: resolvedBlock,
    justified: resolvedJustified,
    justify: resolvedBlock ? resolvedJustify : undefined,
    orientation: context.orientation,
    variant: resolvedVariant,
  })
  const horizontal = context.orientation === 'horizontal'
  const { overflow, viewportRef } = useRailOverflow(horizontal)

  const rail = (
    <TabsPrimitive.List
      aria-label={ariaLabel}
      className={list()}
      data-block={resolvedBlock}
      data-justify={resolvedBlock ? resolvedJustify : undefined}
      data-justified={resolvedJustified}
      data-testid="tabs-list"
      data-variant={resolvedVariant}
    >
      {children}
    </TabsPrimitive.List>
  )

  return (
    <TabsContext.Provider
      value={{
        ...context,
        block: resolvedBlock,
        justified: resolvedJustified,
        justify: resolvedJustify,
        variant: resolvedVariant,
      }}
    >
      {horizontal ? (
        <div
          className={listViewport()}
          data-overflow={overflow}
          data-testid="tabs-list-viewport"
          ref={viewportRef}
        >
          {rail}
        </div>
      ) : (
        rail
      )}
    </TabsContext.Provider>
  )
}

function TabsTrigger({
  value,
  count,
  icon,
  disabled,
  disabledReason,
  children,
}: PropsWithChildren<TabsTriggerProps>) {
  const context = useContext(TabsContext)
  const { trigger, triggerCount } = tabs({
    block: context.block,
    justified: context.justified,
    orientation: context.orientation,
    variant: context.variant,
  })

  const vertical = context.orientation === 'vertical'

  // A reason blocks the tab as surely as `disabled` does. Base UI keeps a
  // disabled tab focusable and in the arrow-key order (aria-disabled, not the
  // attribute) and refuses to activate it, so the reason only adds the
  // tooltip and the description.
  return (
    <DisabledReason
      display={vertical ? 'block' : 'inline'}
      reason={disabledReason}
      side={vertical ? 'right' : 'top'}
    >
      {(a11y) => (
        <TabsPrimitive.Tab
          className={trigger()}
          data-testid="tabs-trigger"
          disabled={Boolean(disabled || disabledReason)}
          value={value}
          {...a11y}
        >
          {icon}
          {children}
          {/* The space keeps the count a word of its own in the tab's name;
              the flex row drops it from the layout. */}
          {count === undefined ? null : ' '}
          {count === undefined ? null : (
            <span className={triggerCount()} data-testid="tabs-trigger-count">
              {count}
            </span>
          )}
        </TabsPrimitive.Tab>
      )}
    </DisabledReason>
  )
}

function TabsContent({ value, children }: PropsWithChildren<TabsContentProps>) {
  const { content } = tabs()

  return (
    <TabsPrimitive.Panel
      className={content()}
      data-testid="tabs-content"
      value={value}
    >
      {children}
    </TabsPrimitive.Panel>
  )
}

const Tabs = Object.assign(TabsRoot, {
  Content: TabsContent,
  List: TabsList,
  Trigger: TabsTrigger,
})

export { Tabs }

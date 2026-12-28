import { Dialog } from '@base-ui/react/dialog'
import {
  type CSSProperties,
  type MouseEvent,
  type PropsWithChildren,
  useMemo,
} from 'react'
import { tv } from 'tailwind-variants'
import { Button } from '@/components/button'
import {
  DialogFooterProgress,
  DialogLayout,
  DialogRail,
  DialogRailGroup,
  dialogLayoutUtilities,
  useDialogInitialFocus,
} from '@/components/modal/modal.shared'
import {
  DialogTabs,
  DialogTabsProvider,
  dialogTabsUtilities,
  useDialogTabsRow,
} from '@/components/modal/modal.tabs.shared'
import { usePortalContainer } from '@/components/portal-provider'
import { useTuryMessages } from '@/components/tury-messages-provider'
import { useHeldWhileClosing } from '@/hooks/use-held-while-closing'
import { X } from '@/internal/icons'
import { axes } from '@/support/utils'

import type { SheetComposition } from './sheet.shared'
import {
  NO_ANCESTORS,
  type SheetLayerPosition,
  SheetStackContext,
  type SheetStackScope,
  useSheetLayer,
  useSheetPile,
  yieldsToCover,
} from './sheet.stack'
import type {
  SheetBodyProps,
  SheetFooterProps,
  SheetHeaderProps,
  SheetProps,
  SheetRailGroupProps,
  SheetRailProps,
  SheetSide,
  SheetSize,
  SheetTabsProps,
} from './sheet.types'

/**
 * The rail beside the pane and the footer's progress bar, as Modal paints
 * them: utilities and rendering come from `modal/modal.shared`, the slot
 * names are Sheet's own.
 */
const railStyles = tv({
  defaultVariants: {
    side: 'start',
  },
  slots: {
    rail: ['sheet-rail', dialogLayoutUtilities.rail],
    railContent: ['sheet-rail-content', dialogLayoutUtilities.railContent],
    railGroup: ['sheet-rail-group', dialogLayoutUtilities.railGroup],
    railGroupLabel: [
      'sheet-rail-group-label',
      dialogLayoutUtilities.railGroupLabel,
    ],
    railTitle: ['sheet-rail-title', dialogLayoutUtilities.railTitle],
  },
  variants: {
    side: {
      end: {
        rail: dialogLayoutUtilities.railAtEnd,
      },
      start: {
        rail: dialogLayoutUtilities.railAtStart,
      },
    },
  },
})

const progressStyles = tv({
  slots: {
    footerProgress: [
      'sheet-footer-progress',
      dialogLayoutUtilities.footerProgress,
    ],
    footerProgressIndicator: [
      'sheet-footer-progress-indicator',
      dialogLayoutUtilities.footerProgressIndicator,
    ],
    footerProgressTrack: [
      'sheet-footer-progress-track',
      dialogLayoutUtilities.footerProgressTrack,
    ],
  },
})

const DEFAULT_WIDTH = 24
const PILE_STEP = 3

// The width each size stops at, in rem: the `sm:max-w-*` of the variants below.
const WIDTHS: Record<Exclude<SheetSize, 'full'>, number> = {
  '2xl': 72,
  lg: 42,
  md: 32,
  sm: 28,
  xl: 56,
}

function widthOf(size: SheetSize | undefined): number {
  return size === undefined || size === 'full' ? DEFAULT_WIDTH : WIDTHS[size]
}

/**
 * How far a covered sheet steps back, in rem: one step at least, and a step
 * past the edge of the sheet right over it, which stepped back the same way.
 */
function recessOf(
  size: SheetSize | undefined,
  coveredBy: SheetLayerPosition['coveredBy'],
): number {
  if (coveredBy.length === 0) {
    return 0
  }

  const [nearest, ...further] = coveredBy
  const edge = widthOf(nearest) + recessOf(nearest, further)

  return Math.max(
    recessOf(nearest, further) + PILE_STEP,
    edge + PILE_STEP - widthOf(size),
  )
}

function pileStyleOf(
  side: SheetSide,
  size: SheetSize | undefined,
  coveredBy: SheetLayerPosition['coveredBy'],
): CSSProperties | undefined {
  if (coveredBy.length === 0) {
    return undefined
  }

  const recess = recessOf(size, coveredBy)
  const style: Record<string, string> = {
    '--sheet-dim': String(Math.max(1 - coveredBy.length * 0.4, 0.35)),
    '--sheet-recess': `${side === 'right' ? -recess : recess}rem`,
    '--sheet-scale': String(Math.max(1 - coveredBy.length * 0.04, 0.88)),
  }

  return style
}

const styles = tv({
  compoundVariants: [
    // Shrinking towards the edge that shows keeps that edge where the step put it.
    {
      class: {
        popup: 'origin-left',
      },
      covered: true,
      side: 'right',
    },
    {
      class: {
        popup: 'origin-right',
      },
      covered: true,
      side: 'left',
    },
    {
      class: {
        popup:
          'translate-x-(--sheet-recess) scale-(--sheet-scale) brightness-(--sheet-dim)',
      },
      covered: true,
      side: ['left', 'right'],
    },
    {
      class: {
        popup:
          'inset-x-auto bottom-4 left-1/2 h-auto w-auto max-w-[calc(100vw-2rem)] -translate-x-1/2 border-t',
      },
      side: 'bottom',
      variant: 'floating',
    },
    {
      class: {
        popup:
          'inset-x-auto top-4 left-1/2 h-auto w-auto max-w-[calc(100vw-2rem)] -translate-x-1/2 border-b',
      },
      side: 'top',
      variant: 'floating',
    },
    {
      class: {
        popup:
          'inset-y-auto top-1/2 right-4 h-auto w-auto max-h-[min(calc(100dvh-2rem),calc(100%-2rem))] -translate-y-1/2 border-l',
      },
      side: 'right',
      variant: 'floating',
    },
    {
      class: {
        popup:
          'inset-y-auto top-1/2 left-4 h-auto w-auto max-h-[min(calc(100dvh-2rem),calc(100%-2rem))] -translate-y-1/2 border-r',
      },
      side: 'left',
      variant: 'floating',
    },
    {
      bordered: true,
      class: {
        footer: 'border-border border-t',
        header: 'border-border border-b',
        tabs: dialogTabsUtilities.rowBordered,
      },
    },
    // The rule goes under the tabs, which are the header's last row.
    {
      bordered: true,
      class: {
        header: dialogTabsUtilities.headerBordered,
      },
      withTabs: true,
    },
    {
      class: {
        popup: 'sm:max-w-md',
      },
      side: ['left', 'right'],
      size: 'sm',
    },
    {
      class: {
        popup: 'sm:max-w-lg',
      },
      side: ['left', 'right'],
      size: 'md',
    },
    {
      class: {
        popup: 'sm:max-w-2xl',
      },
      side: ['left', 'right'],
      size: 'lg',
    },
    {
      class: {
        popup: 'sm:max-w-4xl',
      },
      side: ['left', 'right'],
      size: 'xl',
    },
    {
      class: {
        popup: 'sm:max-w-6xl',
      },
      side: ['left', 'right'],
      size: '2xl',
    },
    // A floating side sheet that is a panel, not a bar: it runs the height of
    // the screen, a rem away from its edges, and takes the width of its `size`
    // whatever it holds, so it does not resize as the record in it loads.
    {
      class: {
        popup:
          'top-4 bottom-4 h-auto max-h-none w-[calc(100%-2rem)] translate-y-0',
      },
      height: 'full',
      side: ['left', 'right'],
      variant: 'floating',
    },
    // `full` covers the screen along the sheet's axis: a landing page's menu
    // on a phone, a reader that needs the whole width. The same at every
    // width — it is a size the consumer picks, not a breakpoint.
    {
      class: {
        popup: 'w-full sm:max-w-none',
      },
      side: ['left', 'right'],
      size: 'full',
      variant: 'default',
    },
    {
      class: {
        popup: 'h-full max-h-none',
      },
      side: ['top', 'bottom'],
      size: 'full',
      variant: 'default',
    },
    {
      class: {
        popup: 'w-[calc(100%-2rem)] max-w-none',
      },
      side: ['left', 'right'],
      size: 'full',
      variant: 'floating',
    },
    {
      class: {
        popup: 'h-[calc(100%-2rem)] max-h-none',
      },
      side: ['top', 'bottom'],
      size: 'full',
      variant: 'floating',
    },
  ],
  defaultVariants: {
    height: 'auto',
    side: 'right',
    variant: 'default',
  },
  slots: {
    backdrop: [
      'sheet-backdrop fixed inset-0 z-50',
      'transition-opacity duration-200 ease-in-out',
      'data-ending-style:opacity-0 data-starting-style:opacity-0',
    ],
    body: 'sheet-body min-h-0 flex-1 overflow-y-auto p-5',
    close: 'sheet-close absolute top-4 right-4',
    description: 'sheet-description text-muted-foreground text-sm',
    // Header and footer never shrink: the body is the only part that scrolls.
    footer: 'sheet-footer relative flex shrink-0 flex-row-reverse gap-3 p-5',
    header: [
      'sheet-header relative flex shrink-0 items-start justify-between gap-4 p-5',
      '[&:has(.sheet-close)_.sheet-header-content]:pr-10',
      '[&:not(:has(.sheet-description))_.sheet-close]:top-1/2',
      '[&:not(:has(.sheet-description))_.sheet-close]:-translate-y-1/2',
    ],
    headerContent: 'sheet-header-content flex min-w-0 flex-1 flex-col gap-2',
    // With a rail the popup becomes a row of rail and pane.
    layout: ['sheet-layout', dialogLayoutUtilities.layout],
    pane: ['sheet-pane', dialogLayoutUtilities.pane],
    popup: [
      'sheet-popup fixed z-50 flex min-h-0 flex-col overflow-hidden bg-popover text-popover-foreground [--surface:var(--popover)] shadow-xl outline-none',
      'transition duration-200 ease-in-out',
      'data-ending-style:opacity-0 data-starting-style:opacity-0',
      // Leaving, it shows what it held; nothing in it answers any more.
      'data-closed:pointer-events-none',
    ],
    tabs: ['sheet-tabs', dialogTabsUtilities.row],
    title: 'sheet-title font-heading font-medium text-base leading-none',
  },
  variants: {
    withTabs: {
      true: {
        header: dialogTabsUtilities.header,
      },
    },
    bordered: {
      true: {
        body: '',
        footer: '',
        header: '',
      },
    },
    side: {
      bottom: {
        popup: [
          'inset-x-0 bottom-0 h-auto max-h-[min(calc(100dvh-1rem),calc(100%-1rem))] border-t',
          'data-ending-style:translate-y-full data-starting-style:translate-y-full',
        ],
      },
      left: {
        popup: [
          'inset-y-0 left-0 h-full w-3/4 border-r sm:max-w-sm',
          'data-ending-style:-translate-x-full data-starting-style:-translate-x-full',
        ],
      },
      right: {
        popup: [
          'inset-y-0 right-0 h-full w-3/4 border-l sm:max-w-sm',
          'data-ending-style:translate-x-full data-starting-style:translate-x-full',
        ],
      },
      top: {
        popup: [
          'inset-x-0 top-0 h-auto max-h-[min(calc(100dvh-1rem),calc(100%-1rem))] border-b',
          'data-ending-style:-translate-y-full data-starting-style:-translate-y-full',
        ],
      },
    },
    covered: {
      false: {},
      true: {},
    },
    height: {
      auto: {},
      full: {},
    },
    // The scrim of the sheet under this one already dims the page.
    over: {
      false: {
        backdrop: 'bg-overlay backdrop-blur-overlay',
      },
      true: {
        backdrop: 'bg-transparent',
      },
    },
    piled: {
      false: {},
      true: {
        // Its scrim takes over the dimming when the sheet under it closes.
        backdrop:
          'transition-[opacity,background-color,backdrop-filter] motion-reduce:transition-none',
        popup: 'motion-reduce:transition-none',
      },
    },
    size: {
      '2xl': {},
      full: {},
      lg: {},
      md: {},
      sm: {},
      xl: {},
    },
    // A reading surface (an inbox) on a phone: three quarters of 390px leaves
    // its rows a column of two-word lines, so it takes the whole width there.
    fillOnPhone: {
      false: {},
      true: {
        popup: 'max-sm:w-full',
      },
    },
    variant: {
      default: {},
      floating: {
        popup: 'rounded-xl border shadow-lg',
      },
    },
  },
})

/**
 * Reads the public contract plus `SheetComposition`; the exported type stays
 * `SheetProps`, so only this package's own composers (through `ComposedSheet`)
 * can say where focus returns.
 */
function SheetRoot(properties: PropsWithChildren<SheetProps>) {
  const {
    open,
    side = 'right',
    size,
    variant = 'default',
    height = 'auto',
    modal = true,
    dismissible = true,
    stacked = false,
    onChange,
    children,
    finalFocus,
    fillOnPhone = false,
  } = properties as PropsWithChildren<SheetProps> & SheetComposition
  const portalContainer = usePortalContainer()
  const { initialFocus, popupRef } = useDialogInitialFocus('sheet')
  const layer = useSheetLayer({
    modal,
    open,
    side,
    size,
    stacked,
  })
  const shown = useHeldWhileClosing(layer.open, {
    children,
    height,
    modal,
    position: layer.position,
    side,
    size,
    variant,
  })
  const { coveredBy, over } = shown.position
  const { backdrop, layout, pane, popup } = styles({
    covered: coveredBy.length > 0,
    fillOnPhone,
    height: shown.height,
    over,
    piled: layer.stacks,
    side: shown.side,
    size: shown.size,
    variant: shown.variant,
  })

  function handleOverlayClick(event: MouseEvent<HTMLDivElement>) {
    event.stopPropagation()
  }

  function handleOpenChange(
    nextOpen: boolean,
    details: Dialog.Root.ChangeEventDetails,
  ) {
    if (!yieldsToCover(layer.position, details)) {
      onChange?.(nextOpen)
    }
  }

  return (
    <Dialog.Root
      disablePointerDismissal={!dismissible}
      modal={modal}
      onOpenChange={onChange ? handleOpenChange : undefined}
      open={layer.open}
    >
      <Dialog.Portal container={portalContainer}>
        {/*
          A non-modal sheet renders no backdrop at all. Rendering a transparent
          one would still cover the page, and a surface that exists to comment
          on what is behind it cannot be the thing blocking it. Forced when
          nested: Base UI drops the backdrop of a dialog opened over another,
          and the outside press then lands on the dialog behind instead of on
          this one's scrim, so it never closes.
        */}
        {shown.modal ? (
          <Dialog.Backdrop
            className={backdrop()}
            data-testid="sheet-backdrop"
            forceRender
            onClick={handleOverlayClick}
          />
        ) : null}
        <Dialog.Popup
          className={popup()}
          data-covered={coveredBy.length > 0 ? '' : undefined}
          data-side={shown.side}
          data-size={shown.size}
          data-testid="sheet-popup"
          initialFocus={initialFocus}
          data-variant={shown.variant}
          finalFocus={finalFocus}
          onClick={handleOverlayClick}
          ref={popupRef}
          style={pileStyleOf(shown.side, shown.size, coveredBy)}
        >
          <SheetStackContext.Provider value={layer.scope}>
            <DialogTabsProvider>
              {/* A Sheet.Rail child is lifted beside a pane of the others. */}
              <DialogLayout
                layoutClass={layout()}
                name="sheet"
                paneClass={pane()}
                rail={SheetRail}
              >
                {shown.children}
              </DialogLayout>
            </DialogTabsProvider>
          </SheetStackContext.Provider>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/**
 * Piles stacked sheets that are not written one inside the other: a page's own
 * and those an app shell opens over any page. Wrap what holds both; the last
 * one to open goes on top. Sheets already nested need no Sheet.Stack.
 */
function SheetStack({ children }: PropsWithChildren) {
  const pile = useSheetPile()
  const scope = useMemo<SheetStackScope>(
    () => ({
      ...pile,
      open: true,
      path: NO_ANCESTORS,
      side: undefined,
    }),
    [pile],
  )

  return (
    <SheetStackContext.Provider value={scope}>
      {children}
    </SheetStackContext.Provider>
  )
}

function SheetHeader({
  children,
  closable,
  bordered,
}: PropsWithChildren<SheetHeaderProps>) {
  const { setRow, wanted } = useDialogTabsRow()
  const { header, headerContent, tabs } = styles({
    bordered,
    withTabs: wanted,
  })
  const { close } = styles()
  const labels = useTuryMessages()

  return (
    <>
      <div
        className={header()}
        data-testid="sheet-header"
        data-with-tabs={wanted ? '' : undefined}
      >
        <div className={headerContent()}>{children}</div>
        {closable && (
          <div className={close()}>
            <Dialog.Close
              data-testid="sheet-close"
              render={<Button size="icon-sm" variant="ghost" />}
            >
              <X />
              <span className="sheet-close-label sr-only">
                {labels.common.close}
              </span>
            </Dialog.Close>
          </div>
        )}
      </div>
      {wanted && (
        <div className={tabs()} data-testid="sheet-tabs" ref={setRow} />
      )}
    </>
  )
}

function SheetTitle({ children }: PropsWithChildren) {
  const { title } = styles()

  return (
    <Dialog.Title className={title()} data-testid="sheet-title">
      {children}
    </Dialog.Title>
  )
}

function SheetDescription({ children }: PropsWithChildren) {
  const { description } = styles()

  return (
    <Dialog.Description
      className={description()}
      data-testid="sheet-description"
    >
      {children}
    </Dialog.Description>
  )
}

/** The dialog's tab rail, written beside its panels and held under the title. */
function SheetTabs({ children }: PropsWithChildren<SheetTabsProps>) {
  return <DialogTabs name="sheet">{children}</DialogTabs>
}

function SheetBody({ children, minHeight }: PropsWithChildren<SheetBodyProps>) {
  const { body } = styles()

  return (
    <div
      className={body()}
      data-testid="sheet-body"
      style={
        minHeight === undefined
          ? undefined
          : {
              minHeight,
            }
      }
    >
      {children}
    </div>
  )
}

function SheetFooter({
  children,
  bordered,
  progress,
}: PropsWithChildren<SheetFooterProps>) {
  const { footer } = styles({
    bordered,
  })
  const { footerProgress, footerProgressIndicator, footerProgressTrack } =
    progressStyles()

  return (
    <div className={footer()} data-testid="sheet-footer">
      {progress !== undefined && (
        <DialogFooterProgress
          name="sheet"
          progress={progress}
          progressClass={footerProgress()}
          progressIndicatorClass={footerProgressIndicator()}
          progressTrackClass={footerProgressTrack()}
        />
      )}
      {children}
    </div>
  )
}

function SheetRail({
  children,
  side,
  title,
}: PropsWithChildren<SheetRailProps>) {
  const { rail, railContent, railTitle } = railStyles({
    side,
  })

  return (
    <DialogRail
      attributes={axes(railStyles, {
        side,
      })}
      name="sheet"
      railClass={rail()}
      railContentClass={railContent()}
      railTitleClass={railTitle()}
      title={title}
    >
      {children}
    </DialogRail>
  )
}

function SheetRailGroup({
  children,
  label,
}: PropsWithChildren<SheetRailGroupProps>) {
  const { railGroup, railGroupLabel } = railStyles()
  return (
    <DialogRailGroup
      label={label}
      name="sheet"
      railGroupClass={railGroup()}
      railGroupLabelClass={railGroupLabel()}
    >
      {children}
    </DialogRailGroup>
  )
}

const Sheet = Object.assign(SheetRoot, {
  Body: SheetBody,
  Footer: SheetFooter,
  Header: Object.assign(SheetHeader, {
    Description: SheetDescription,
    Title: SheetTitle,
  }),
  Rail: Object.assign(SheetRail, {
    Group: SheetRailGroup,
  }),
  Stack: SheetStack,
  Tabs: SheetTabs,
})

export { Sheet }

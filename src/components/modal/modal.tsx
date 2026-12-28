import { Dialog } from '@base-ui/react/dialog'
import type { MouseEvent, PropsWithChildren } from 'react'
import { tv } from 'tailwind-variants'
import { Button } from '@/components/button'
import { usePortalContainer } from '@/components/portal-provider'
import { SheetStackContext } from '@/components/sheet/sheet.stack'
import { useTuryMessages } from '@/components/tury-messages-provider'
import { useHeldWhileClosing } from '@/hooks/use-held-while-closing'
import { X } from '@/internal/icons'
import { axes } from '@/support/utils'
import {
  DialogFooterProgress,
  DialogLayout,
  DialogRail,
  DialogRailGroup,
  dialogLayoutUtilities,
  useDialogInitialFocus,
} from './modal.shared'
import {
  DialogTabs,
  DialogTabsProvider,
  dialogTabsUtilities,
  useDialogTabsRow,
} from './modal.tabs.shared'

import type {
  ModalBodyProps,
  ModalFooterProps,
  ModalHeaderProps,
  ModalProps,
  ModalRailGroupProps,
  ModalRailProps,
  ModalTabsProps,
} from './modal.types'

/**
 * The rail beside the pane and the footer's progress bar. Their utilities and
 * rendering are shared with Sheet (`modal/modal.shared`); the slot names
 * are Modal's own.
 */
const railStyles = tv({
  defaultVariants: {
    side: 'start',
  },
  slots: {
    rail: ['modal-rail', dialogLayoutUtilities.rail],
    railContent: ['modal-rail-content', dialogLayoutUtilities.railContent],
    railGroup: ['modal-rail-group', dialogLayoutUtilities.railGroup],
    railGroupLabel: [
      'modal-rail-group-label',
      dialogLayoutUtilities.railGroupLabel,
    ],
    railTitle: ['modal-rail-title', dialogLayoutUtilities.railTitle],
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
      'modal-footer-progress',
      dialogLayoutUtilities.footerProgress,
    ],
    footerProgressIndicator: [
      'modal-footer-progress-indicator',
      dialogLayoutUtilities.footerProgressIndicator,
    ],
    footerProgressTrack: [
      'modal-footer-progress-track',
      dialogLayoutUtilities.footerProgressTrack,
    ],
  },
})

const styles = tv({
  compoundVariants: [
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
  ],
  defaultVariants: {
    height: 'auto',
    size: 'md',
  },
  slots: {
    backdrop: [
      'modal-backdrop fixed inset-0 isolate z-50 bg-overlay backdrop-blur-overlay',
      'data-open:fade-in-0 duration-100 data-open:animate-in',
      'data-closed:fade-out-0 data-closed:animate-out data-closed:fill-mode-forwards',
    ],
    body: 'modal-body min-h-0 flex-1 overflow-auto p-5',
    description: 'modal-description text-muted-foreground text-sm',
    footer: 'modal-footer relative flex shrink-0 flex-row-reverse gap-2 p-5',
    header: 'modal-header flex shrink-0 items-start justify-between gap-2 p-5',
    headerContent: 'modal-header-content flex flex-col gap-1',
    // With a rail the popup becomes a row of rail and pane.
    layout: ['modal-layout', dialogLayoutUtilities.layout],
    pane: ['modal-pane', dialogLayoutUtilities.pane],
    popup: [
      'modal-popup fixed top-1/2 left-1/2 z-50 flex',
      // Capped by the viewport and by the containing block: a popup portalled
      // into a transformed container smaller than the screen still fits it.
      'max-h-[min(90vh,calc(100%-2rem))] w-full',
      '-translate-x-1/2 -translate-y-1/2 flex-col rounded-xl bg-popover [--surface:var(--popover)]',
      'text-popover-foreground shadow-xl outline-none ring-1 ring-foreground/10',
      'data-open:fade-in-0 data-open:zoom-in-95 duration-100 data-open:animate-in',
      'data-closed:fade-out-0 data-closed:zoom-out-95 data-closed:animate-out data-closed:fill-mode-forwards',
      // Leaving, it shows what it held; nothing in it answers any more.
      'data-closed:pointer-events-none',
    ],
    tabs: ['modal-tabs', dialogTabsUtilities.row],
    title: 'modal-title font-heading font-medium text-base leading-none',
  },
  variants: {
    withTabs: {
      true: {
        header: dialogTabsUtilities.header,
      },
    },
    bordered: {
      true: {
        body: 'py-2',
        footer: '',
        header: '',
      },
    },
    // Declared before `size` so a full-screen size, which already owns the
    // whole viewport, wins over a height when both are given.
    height: {
      auto: {},
      full: {
        popup:
          'h-[min(calc(100dvh-2rem),calc(100%-2rem))] max-h-[min(calc(100dvh-2rem),calc(100%-2rem))]',
      },
      tall: {
        popup: 'h-[min(85vh,calc(100%-2rem))]',
      },
    },
    size: {
      '2xl': {
        popup: 'max-w-6xl',
      },
      full: {
        popup:
          'top-0 left-0 h-[min(100dvh,100%)] max-h-[min(100dvh,100%)] max-w-none translate-x-0 translate-y-0 rounded-none shadow-none ring-0',
      },
      lg: {
        popup: 'max-w-2xl',
      },
      md: {
        popup: 'max-w-lg',
      },
      sm: {
        popup: 'max-w-md',
      },
      xl: {
        popup: 'max-w-4xl',
      },
    },
  },
})

function ModalRoot({
  open,
  onChange,
  size,
  height,
  children,
}: PropsWithChildren<ModalProps>) {
  const portalContainer = usePortalContainer()
  const { initialFocus, popupRef } = useDialogInitialFocus('modal')
  const shown = useHeldWhileClosing(open, {
    children,
    height,
    size,
  })
  const { backdrop, layout, pane, popup } = styles({
    height: shown.height,
    size: shown.size,
  })
  function handleOverlayClick(event: MouseEvent<HTMLDivElement>) {
    event.stopPropagation()
  }

  return (
    <Dialog.Root
      onOpenChange={
        onChange ? (nextOpen: boolean) => onChange(nextOpen) : undefined
      }
      open={open}
    >
      <Dialog.Portal container={portalContainer}>
        {/*
          Forced when nested: Base UI drops the backdrop of a dialog opened over
          another, and the outside press then lands on the dialog behind instead
          of on this one's scrim, so it never closes.
        */}
        <Dialog.Backdrop
          className={backdrop()}
          data-testid="modal-backdrop"
          forceRender
          onClick={handleOverlayClick}
        />
        <Dialog.Popup
          className={popup()}
          {...axes(styles, {
            height: shown.height,
            size: shown.size,
          })}
          data-testid="modal-popup"
          initialFocus={initialFocus}
          onClick={handleOverlayClick}
          ref={popupRef}
        >
          {/* A stacked Sheet opened from here covers the modal: a pile of its own. */}
          <SheetStackContext.Provider value={null}>
            <DialogTabsProvider>
              {/* A Modal.Rail child is lifted beside a pane of the others. */}
              <DialogLayout
                layoutClass={layout()}
                name="modal"
                paneClass={pane()}
                rail={ModalRail}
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

function ModalHeader({
  children,
  closable,
  bordered,
}: PropsWithChildren<ModalHeaderProps>) {
  const labels = useTuryMessages()
  const { setRow, wanted } = useDialogTabsRow()
  const { header, headerContent, tabs } = styles({
    bordered,
    withTabs: wanted,
  })
  return (
    <>
      <div
        className={header()}
        data-testid="modal-header"
        data-with-tabs={wanted ? '' : undefined}
      >
        <div className={headerContent()}>{children}</div>
        {closable && (
          <Dialog.Close
            data-testid="modal-close"
            render={
              <Button
                ariaLabel={labels.common.close}
                size="icon-sm"
                variant="ghost"
              />
            }
          >
            <X />
          </Dialog.Close>
        )}
      </div>
      {wanted && (
        <div className={tabs()} data-testid="modal-tabs" ref={setRow} />
      )}
    </>
  )
}

function ModalHeaderTitle({ children }: PropsWithChildren) {
  const { title } = styles()
  return (
    <Dialog.Title className={title()} data-testid="modal-title">
      {children}
    </Dialog.Title>
  )
}

function ModalHeaderDescription({ children }: PropsWithChildren) {
  const { description } = styles()
  return (
    <Dialog.Description
      className={description()}
      data-testid="modal-description"
    >
      {children}
    </Dialog.Description>
  )
}

/** The dialog's tab rail, written beside its panels and held under the title. */
function ModalTabs({ children }: PropsWithChildren<ModalTabsProps>) {
  return <DialogTabs name="modal">{children}</DialogTabs>
}

function ModalBody({ children }: PropsWithChildren<ModalBodyProps>) {
  const { body } = styles()
  return (
    <div className={body()} data-testid="modal-body">
      {children}
    </div>
  )
}

function ModalFooter({
  children,
  bordered,
  progress,
}: PropsWithChildren<ModalFooterProps>) {
  const { footer } = styles({
    bordered,
  })
  const { footerProgress, footerProgressIndicator, footerProgressTrack } =
    progressStyles()
  return (
    <div className={footer()} data-testid="modal-footer">
      {progress !== undefined && (
        <DialogFooterProgress
          name="modal"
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

function ModalRail({
  children,
  side,
  title,
}: PropsWithChildren<ModalRailProps>) {
  const { rail, railContent, railTitle } = railStyles({
    side,
  })
  return (
    <DialogRail
      attributes={axes(railStyles, {
        side,
      })}
      name="modal"
      railClass={rail()}
      railContentClass={railContent()}
      railTitleClass={railTitle()}
      title={title}
    >
      {children}
    </DialogRail>
  )
}

function ModalRailGroup({
  children,
  label,
}: PropsWithChildren<ModalRailGroupProps>) {
  const { railGroup, railGroupLabel } = railStyles()
  return (
    <DialogRailGroup
      label={label}
      name="modal"
      railGroupClass={railGroup()}
      railGroupLabelClass={railGroupLabel()}
    >
      {children}
    </DialogRailGroup>
  )
}

const Modal = Object.assign(ModalRoot, {
  Body: ModalBody,
  Footer: ModalFooter,
  Header: Object.assign(ModalHeader, {
    Description: ModalHeaderDescription,
    Title: ModalHeaderTitle,
  }),
  Rail: Object.assign(ModalRail, {
    Group: ModalRailGroup,
  }),
  Tabs: ModalTabs,
})

export { Modal }

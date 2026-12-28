import { tv } from 'tailwind-variants'

export const styles = tv({
  defaultVariants: {
    layout: 'slider',
    mode: 'gallery',
  },
  slots: {
    backdrop: [
      'lightbox-backdrop fixed inset-0 isolate z-50 bg-overlay backdrop-blur-overlay',
      'data-open:fade-in-0 duration-150 data-open:animate-in',
      'data-closed:fade-out-0 data-closed:animate-out',
      'motion-reduce:animate-none',
    ],
    badge: [
      'lightbox-badge pointer-events-none z-10 whitespace-nowrap rounded-md',
      'bg-popover/90 px-2 py-1 font-medium text-popover-foreground text-xs shadow-sm',
    ],
    caption: [
      'lightbox-caption mx-auto max-w-prose rounded-lg bg-popover/90 px-3 py-2',
      'text-center text-popover-foreground text-sm shadow-sm ring-1 ring-foreground/10',
    ],
    counter: [
      'lightbox-counter rounded-lg bg-popover/90 px-3 py-1.5 font-medium',
      'text-popover-foreground text-sm tabular-nums shadow-sm ring-1 ring-foreground/10',
    ],
    divider: 'lightbox-divider pointer-events-none absolute inset-0 z-10',
    dividerControl: 'lightbox-divider-control absolute inset-0',
    dividerThumb: [
      'lightbox-divider-thumb group/divider pointer-events-auto flex h-full w-10 cursor-ew-resize touch-none items-center justify-center outline-none',
      'before:absolute before:inset-y-0 before:left-1/2 before:w-0.5 before:-translate-x-1/2 before:bg-popover before:shadow-[0_0_0_1px_color-mix(in_oklab,var(--color-foreground)_30%,transparent)]',
      'has-focus-visible:before:bg-ring',
    ],
    dividerHandle: [
      'lightbox-divider-handle relative flex size-9 items-center justify-center rounded-full',
      'bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10',
      'group-has-focus-visible/divider:ring-3 group-has-focus-visible/divider:ring-ring/50',
      '[&_svg]:size-3.5',
    ],
    footer: 'lightbox-footer z-10 shrink-0 px-4 pb-4',
    frame:
      'lightbox-frame relative flex size-full min-h-0 min-w-0 items-center justify-center overflow-hidden',
    image: [
      'lightbox-image max-h-full max-w-full select-none object-contain',
      'transition-transform duration-200 ease-out will-change-transform',
      'data-dragging:transition-none motion-reduce:transition-none',
    ],
    layer: 'lightbox-layer absolute inset-0',
    layerImage: [
      'lightbox-layer-image size-full select-none object-contain',
      'transition-transform duration-200 ease-out will-change-transform',
      'data-dragging:transition-none motion-reduce:transition-none',
    ],
    navigation:
      'lightbox-navigation absolute top-1/2 z-10 -translate-y-1/2 data-[side=end]:right-4 data-[side=start]:left-4',
    popup: [
      'lightbox-popup fixed inset-0 z-50 flex flex-col outline-none',
      'data-open:fade-in-0 duration-150 data-open:animate-in',
      'data-closed:fade-out-0 data-closed:animate-out',
      'motion-reduce:animate-none',
    ],
    stage: [
      'lightbox-stage relative min-h-0 flex-1 touch-none select-none overflow-hidden px-4 pb-4',
      'data-zoomed:cursor-grab data-dragging:cursor-grabbing',
    ],
    toolbar:
      'lightbox-toolbar z-10 flex shrink-0 items-center justify-between gap-2 p-4',
    toolbarGroup: [
      'lightbox-toolbar-group flex items-center gap-1 rounded-lg bg-popover/90 p-1',
      'text-popover-foreground shadow-sm ring-1 ring-foreground/10',
    ],
    zoomLevel: 'lightbox-zoom-level min-w-12 text-center text-sm tabular-nums',
  },
  variants: {
    layout: {
      'side-by-side': {
        badge: 'shrink-0',
        frame: 'flex-col gap-2',
        layerImage: 'size-auto min-h-0 max-h-full max-w-full',
        stage: 'grid grid-cols-2 gap-2',
      },
      slider: {
        badge:
          'absolute top-3 data-[side=end]:left-full data-[side=start]:right-full data-[side=end]:ml-2 data-[side=start]:mr-2',
        stage: 'flex',
      },
    },
    mode: {
      compare: {},
      gallery: {
        stage: 'flex items-center justify-center px-20',
      },
    },
  },
})

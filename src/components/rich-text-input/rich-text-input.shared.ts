import { tv } from 'tailwind-variants'

import { richTextFlow } from '@/components/rich-text/rich-text.shared'

/** The box, the same around the skeleton, the editor and the plain field. */
export const styles = tv({
  defaultVariants: {
    disabled: false,
    fill: false,
    size: 'md',
  },
  slots: {
    // The text scrolls inside the box, so the toolbar is always at hand.
    area: 'rich-text-input-area flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain max-h-[min(36rem,70dvh)] group-data-fill-field/rich-text-input:max-h-none',
    content: [
      richTextFlow,
      'rich-text-input-content w-full shrink-0 grow cursor-text whitespace-break-spaces outline-none',
      'min-h-[calc(var(--rich-text-input-rows)*1lh+1.5rem)] py-3',
      // The hint of an empty text takes no room in it.
      '[&_.is-editor-empty:first-child]:before:pointer-events-none [&_.is-editor-empty:first-child]:before:float-left [&_.is-editor-empty:first-child]:before:h-0 [&_.is-editor-empty:first-child]:before:text-muted-foreground [&_.is-editor-empty:first-child]:before:content-[attr(data-placeholder)]',
      '[&_.ProseMirror-selectednode]:rounded-sm [&_.ProseMirror-selectednode]:outline-2 [&_.ProseMirror-selectednode]:outline-ring',
      '[&_a]:cursor-text',
    ],
    loading: 'rich-text-input-loading sr-only',
    root: [
      'rich-text-input-root group/rich-text-input relative flex w-full min-w-0 flex-col rounded-lg border border-input bg-transparent transition-colors motion-reduce:transition-none',
      'has-[.rich-text-input-content:focus]:border-ring has-[.rich-text-input-content:focus]:ring-3 has-[.rich-text-input-content:focus]:ring-ring/50',
      'data-invalid:border-destructive data-invalid:ring-3 data-invalid:ring-destructive/20',
      'dark:bg-input/30 dark:data-invalid:border-destructive/50 dark:data-invalid:ring-destructive/40',
    ],
    skeletonBar: 'rich-text-input-skeleton-bar flex w-3/4 flex-col gap-3',
    toolbar:
      'rich-text-input-toolbar flex min-h-11 shrink-0 flex-wrap items-center gap-0.5 border-input border-b p-1',
    toolbarSeparator:
      'rich-text-input-toolbar-separator mx-1 h-5 w-px shrink-0 bg-border',
    tool: [
      'rich-text-input-tool inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground',
      'outline-none transition-colors motion-reduce:transition-none',
      'hover:bg-muted hover:text-foreground',
      'focus-visible:ring-3 focus-visible:ring-ring/50',
      'aria-pressed:bg-accent aria-pressed:text-accent-foreground aria-pressed:hover:bg-accent',
      'data-popup-open:bg-muted data-popup-open:text-foreground',
      'aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:bg-transparent aria-disabled:hover:text-muted-foreground',
    ],
    toolStyleName: 'rich-text-input-tool-style-name truncate',
    toolStyle:
      'rich-text-input-tool-style w-36 justify-between gap-2 px-2.5 font-medium text-foreground text-sm',
  },
  variants: {
    disabled: {
      true: {
        root: 'cursor-not-allowed bg-input/50 opacity-50 dark:bg-input/80',
      },
    },
    fill: {
      false: {},
      true: {
        root: 'min-h-64 flex-1',
      },
    },
    size: {
      lg: {
        content: 'px-(--field-inset-lg) text-base/relaxed md:text-sm/relaxed',
      },
      md: {
        content: 'px-(--field-inset-md) text-base/relaxed md:text-sm/relaxed',
      },
      sm: {
        content: 'px-(--field-inset-sm) text-sm/relaxed',
      },
    },
  },
})

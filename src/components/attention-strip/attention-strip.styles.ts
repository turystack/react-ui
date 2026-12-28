import { tv } from 'tailwind-variants'

export const styles = tv({
  defaultVariants: {
    tone: 'warning',
  },
  slots: {
    action: 'attention-strip-action ml-auto inline-flex shrink-0 items-center',
    item: 'attention-strip-item flex min-h-12 items-center gap-3 px-4 py-2.5',
    label: 'attention-strip-label min-w-0 flex-1 text-foreground text-sm',
    list: 'attention-strip-list m-0 list-none divide-y divide-border overflow-hidden rounded-lg border border-border bg-card p-0',
    root: 'attention-strip flex flex-col gap-2',
    title:
      'attention-strip-title px-1 font-medium text-muted-foreground text-sm',
    value:
      'attention-strip-value inline-flex min-w-9 shrink-0 items-center justify-center rounded-full px-2 py-1 font-semibold text-sm tabular-nums',
  },
  // The figure is text, so its colour holds 4.5:1 on its own tint: a tint
  // past 5% pulls the warning's amber under AA, as on Badge's soft variants,
  // and the info figure reads in the text colour over the muted fill.
  variants: {
    tone: {
      danger: {
        value: 'bg-destructive/5 text-destructive',
      },
      info: {
        value: 'bg-muted text-foreground',
      },
      warning: {
        value: 'bg-warning/5 text-warning',
      },
    },
  },
})

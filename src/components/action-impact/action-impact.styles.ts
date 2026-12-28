import { tv } from 'tailwind-variants'

/** Past this many sampled records the list scrolls inside a fixed height. */
export const SAMPLE_VISIBLE = 5

export const styles = tv({
  defaultVariants: {
    bounded: false,
  },
  slots: {
    blocker: 'action-impact-blocker text-sm',
    blockers: 'action-impact-blockers flex flex-col gap-1',
    kind: 'action-impact-kind flex flex-col gap-1',
    kindCount: 'action-impact-kind-count font-medium text-sm',
    remainder: 'action-impact-remainder text-muted-foreground text-xs',
    root: 'action-impact flex flex-col gap-3',
    sample: 'action-impact-sample block truncate text-muted-foreground text-sm',
    samples: 'action-impact-samples',
    section: 'action-impact-section flex flex-col gap-2',
    sectionTitle:
      'action-impact-section-title text-muted-foreground text-xs uppercase tracking-wide',
  },
  variants: {
    // A fixed height, not a max: ScrollArea takes the height it is given, and
    // a radius of twenty names would otherwise grow the dialog off the screen.
    bounded: {
      true: {
        samples: 'h-28',
      },
    },
  },
})

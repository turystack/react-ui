import { tv } from 'tailwind-variants'

export const styles = tv({
  defaultVariants: {
    size: 'md',
  },
  slots: {
    accepted: 'file-picker-accepted text-center text-muted-foreground text-xs',
    dropzone: [
      'file-picker-dropzone flex w-full cursor-pointer items-center justify-center',
      'rounded-lg border-2 border-border border-dashed bg-transparent text-muted-foreground',
      'outline-none transition-colors hover:border-primary/50 hover:bg-muted/50',
      'focus-visible:ring-3 focus-visible:ring-ring/50',
    ],
    hint: 'file-picker-hint text-center text-sm',
    icon: 'file-picker-icon shrink-0 text-muted-foreground',
    root: 'file-picker-root flex w-full min-w-0 flex-col',
    text: 'file-picker-text flex min-w-0 flex-col gap-1',
  },
  variants: {
    // `disabled` leaves the zone out of use; a blocked zone keeps the pointer
    // so its tooltip can still say why.
    blocked: {
      true: {
        dropzone:
          'cursor-not-allowed opacity-50 hover:border-border hover:bg-transparent',
      },
    },
    disabled: {
      true: {
        dropzone: 'pointer-events-none cursor-not-allowed opacity-50',
      },
    },
    dragOver: {
      true: {
        dropzone: 'border-primary bg-muted/50',
      },
    },
    size: {
      md: {
        dropzone: 'flex-col gap-2 p-8',
        icon: 'size-8',
      },
      sm: {
        accepted: 'text-start',
        dropzone: 'flex-row justify-start gap-3 px-4 py-3',
        hint: 'text-start',
        icon: 'size-5',
        text: 'items-start',
      },
    },
  },
})

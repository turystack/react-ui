import { tv } from 'tailwind-variants'

export const styles = tv({
  defaultVariants: {
    size: 'md',
  },
  slots: {
    actions: 'signature-pad-actions ms-auto flex items-center gap-1',
    // Where the signature sits, drawn or typed; the placeholder rests on it.
    baseline:
      'signature-pad-baseline pointer-events-none absolute inset-x-6 bottom-[28%] border-border border-b border-dashed',
    canvas:
      'signature-pad-canvas absolute inset-0 size-full cursor-crosshair touch-none text-foreground',
    hint: 'signature-pad-hint sr-only',
    placeholder:
      'signature-pad-placeholder pointer-events-none absolute bottom-[28%] left-6 mb-1 select-none text-muted-foreground text-sm',
    root: 'signature-pad-root m-0 flex w-full min-w-0 flex-col gap-2 rounded-md border-0 p-0 text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
    status: 'signature-pad-status sr-only',
    surface:
      'signature-pad-surface relative w-full overflow-hidden rounded-md border border-input bg-background',
    toolbar: 'signature-pad-toolbar flex min-w-0 flex-wrap items-center gap-2',
    typed:
      "signature-pad-typed pointer-events-none absolute inset-x-6 bottom-[28%] truncate text-center text-foreground leading-normal [font-family:'Snell_Roundhand','Segoe_Script','Brush_Script_MT',cursive]",
    typedName: 'signature-pad-typed-name min-w-0 flex-1 basis-48',
  },
  variants: {
    inert: {
      true: {
        canvas: 'cursor-not-allowed',
        surface: 'opacity-50',
      },
    },
    invalid: {
      true: {
        surface: 'border-destructive ring-3 ring-destructive/20',
      },
    },
    size: {
      lg: {
        surface: 'h-56',
        typed: 'text-5xl',
      },
      md: {
        surface: 'h-40',
        typed: 'text-4xl',
      },
      sm: {
        surface: 'h-28',
        typed: 'text-3xl',
      },
    },
  },
})

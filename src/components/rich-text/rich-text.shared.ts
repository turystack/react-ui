import { tv } from 'tailwind-variants'

/** The space between two blocks, and words that never leave the box. */
export const richTextFlow = 'wrap-anywhere text-foreground [&>*+*]:mt-3'

/**
 * How a formatted text looks, once for both sides: RichText paints it when it
 * is read and RichTextInput while it is written, so what a person sees in the
 * editor is what the others will see. Sizes are relative to the text's own.
 */
export const richTextStyles = tv({
  defaultVariants: {
    level: 1,
    ordered: false,
    size: 'md',
  },
  slots: {
    bold: 'rich-text-bold font-semibold',
    divider:
      'rich-text-divider not-first:mt-5! mb-5 border-0 border-border border-t',
    heading: 'rich-text-heading not-first:mt-6! font-semibold leading-snug',
    italic: 'rich-text-italic italic',
    item: 'rich-text-item [&>*+*]:mt-1.5',
    link: 'rich-text-link font-medium underline underline-offset-4',
    list: 'rich-text-list pl-7 marker:text-muted-foreground [&>*+*]:mt-1.5',
    // An empty line keeps its height, as the writer left it.
    paragraph: 'rich-text-paragraph min-h-[1lh]',
    quote:
      'rich-text-quote border-border border-l-2 pl-4 text-muted-foreground [&>*+*]:mt-1.5',
    root: ['rich-text', richTextFlow],
  },
  variants: {
    level: {
      1: {
        heading: 'text-[1.375em]',
      },
      2: {
        heading: 'text-[1.175em]',
      },
      3: {
        heading: 'text-[1em]',
      },
    },
    ordered: {
      false: {
        list: 'list-disc',
      },
      true: {
        list: 'list-decimal marker:tabular-nums',
      },
    },
    size: {
      md: {
        root: 'text-base/relaxed',
      },
      sm: {
        root: 'text-sm/relaxed',
      },
    },
  },
})

/** What a link of a formatted text carries: the page it opens never reaches this one. */
export const LINK_REL = 'noopener noreferrer nofollow'

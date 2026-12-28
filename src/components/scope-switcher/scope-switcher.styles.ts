import { tv } from 'tailwind-variants'

export const styles = tv({
  compoundVariants: [
    // On the icon rail the media is the whole trigger, whichever edge it had:
    // a bordered box with padding would not fit the rail's icon column, so it
    // is a square the size of the rail's icon buttons.
    {
      class: {
        trigger:
          'size-8 justify-center gap-0 rounded-md border-transparent bg-transparent p-0 hover:bg-accent',
      },
      collapsed: true,
      variant: ['card', 'inline'],
    },
  ],
  defaultVariants: {
    collapsed: false,
    variant: 'card',
  },
  slots: {
    action: 'scope-switcher-action flex min-w-0 items-center gap-2',
    // The row that returns from the second screen: quiet, like a breadcrumb.
    back: 'scope-switcher-back flex min-w-0 items-center gap-1 text-muted-foreground text-sm',
    // The row that opens a group on the second screen: quieter than a scope.
    behind:
      'scope-switcher-behind flex w-full min-w-0 items-center gap-2 text-muted-foreground text-xs',
    behindChevron:
      'scope-switcher-behind-chevron flex shrink-0 items-center [&_svg]:size-4',
    behindLabel: 'scope-switcher-behind-label min-w-0 flex-1 truncate',
    // Os avatares da linha são um sinal, não uma escolha: menores que os de uma opção.
    behindMedia:
      'scope-switcher-behind-media flex shrink-0 items-center [&_.avatar-root]:size-5 [&_.avatar-group-count]:size-5 [&_.avatar-fallback]:text-[0.5625rem] [&_.avatar-group-count]:text-[0.5625rem] [&_.avatar-group>*:not(:first-child)]:-ml-1.5',
    actionIcon:
      'scope-switcher-action-icon flex shrink-0 items-center [&_svg]:size-4',
    chevron:
      'scope-switcher-chevron flex shrink-0 items-center text-muted-foreground [&_svg]:size-4',
    create:
      'scope-switcher-create flex min-w-0 items-center gap-2.5 font-medium text-muted-foreground',
    createIcon:
      'scope-switcher-create-icon grid size-7 shrink-0 place-items-center rounded-md border border-border border-dashed [&_svg]:size-4',
    description:
      'scope-switcher-description truncate font-normal text-muted-foreground text-xs',
    label: 'scope-switcher-label truncate',
    media: 'scope-switcher-media flex shrink-0 items-center',
    menu: 'scope-switcher-menu flex flex-col',
    option: 'scope-switcher-option flex min-w-0 items-center gap-2.5',
    optionDescription:
      'scope-switcher-option-description truncate text-muted-foreground text-xs',
    optionLabel: 'scope-switcher-option-label truncate',
    optionMedia: 'scope-switcher-option-media flex shrink-0 items-center',
    optionText: 'scope-switcher-option-text flex min-w-0 flex-col',
    root: 'scope-switcher flex min-w-0 max-w-full',
    text: 'scope-switcher-text flex min-w-0 flex-1 flex-col text-left',
    trigger:
      'scope-switcher-trigger flex min-w-0 max-w-full cursor-pointer items-center outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50',
  },
  variants: {
    collapsed: {
      false: {},
      true: {
        chevron: 'hidden',
        text: 'hidden',
      },
    },
    variant: {
      // The up/down pair says "opens a list of these": react-icons has no
      // single chevrons-up-down, so two chevrons stack, overlapped to one glyph.
      card: {
        chevron: 'flex-col [&_svg+svg]:-mt-2 [&_svg]:size-3.5',
        label: 'font-medium text-sm',
        trigger:
          'w-full gap-2 rounded-lg border border-border bg-card/40 px-2 py-1.5 hover:border-foreground/25',
      },
      // Flat and in the type of where it sits — the brand's bold title or its
      // muted subtitle — so the same switcher reads right in either line.
      inline: {
        chevron: 'text-inherit opacity-60 [&_svg]:size-3.5',
        description: 'hidden',
        media: 'hidden',
        trigger:
          'gap-1 rounded-md px-1.5 py-0.5 hover:bg-accent hover:text-accent-foreground aria-expanded:bg-accent',
      },
    },
  },
})

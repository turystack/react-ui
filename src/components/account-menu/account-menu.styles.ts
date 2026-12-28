import { tv } from 'tailwind-variants'

export const styles = tv({
  defaultVariants: {
    trigger: 'avatar',
  },
  slots: {
    account: 'account-menu-account flex min-w-0 flex-1 items-center gap-2.5',
    accountEmail:
      'account-menu-account-email truncate text-muted-foreground text-xs',
    accountName: 'account-menu-account-name truncate font-medium',
    accountText: 'account-menu-account-text flex min-w-0 flex-col',
    addAccountIcon:
      'account-menu-add-account-icon grid size-7 shrink-0 place-items-center rounded-full border border-border border-dashed',
    avatar: 'account-menu-avatar relative flex',
    // A small badge on the avatar's corner, pushed outward, so the initials
    // stay clear.
    editAvatar:
      'account-menu-edit-avatar absolute -right-1.5 -bottom-1.5 grid size-5 cursor-pointer place-items-center rounded-full border border-border bg-background text-foreground shadow-sm outline-none transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 data-highlighted:bg-accent [&_svg]:size-3',
    email:
      'account-menu-email max-w-full truncate text-muted-foreground text-xs',
    greeting: 'account-menu-greeting max-w-full truncate font-medium text-base',
    header:
      'account-menu-header flex flex-col items-center gap-3 px-2.5 pt-2 pb-3 text-center',
    menu: 'account-menu-menu flex flex-col',
    // A choice: the capitalised muted label over a pill of segments.
    preference: 'account-menu-preference flex flex-col gap-1.5 px-1 py-1.5',
    preferenceLabel:
      'account-menu-preference-label px-1.5 font-medium text-[0.6875rem] text-muted-foreground uppercase leading-none tracking-wider',
    preferenceOption:
      'account-menu-preference-option flex min-w-0 flex-1 cursor-pointer select-none items-center justify-center gap-1.5 rounded-full px-2 py-1.5 font-medium text-muted-foreground text-xs outline-none transition-colors hover:text-foreground data-checked:bg-background data-checked:text-foreground data-checked:shadow-sm data-highlighted:ring-2 data-highlighted:ring-ring/50 dark:data-checked:bg-input/50 [&_svg]:pointer-events-none [&_svg]:size-3.5 [&_svg]:shrink-0',
    preferenceOptionLabel: 'account-menu-preference-option-label truncate',
    preferenceTrack:
      'account-menu-preference-track flex gap-0.5 rounded-full bg-muted p-0.75',
    root: 'account-menu flex min-w-0',
    // Both triggers carry the slot; only the avatar paints it here — the row
    // is a Sidebar.Menu.Button and keeps that row's own look.
    trigger: 'account-menu-trigger',
    // The up/down pair, stacked and overlapped to one glyph (react-icons has
    // no single chevrons-up-down).
    triggerChevron:
      'account-menu-trigger-chevron flex flex-col items-center [&_svg+svg]:-mt-2 [&_svg]:size-3.5!',
  },
  variants: {
    trigger: {
      avatar: {
        root: 'inline-flex',
        trigger:
          'inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full outline-none transition-opacity hover:opacity-90 focus-visible:ring-3 focus-visible:ring-ring/50',
      },
      row: {
        root: 'w-full',
      },
    },
  },
})

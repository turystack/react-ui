import { tv } from 'tailwind-variants'

export const styles = tv({
  defaultVariants: {
    as: 'dropdown',
  },
  slots: {
    button: 'action-menu-button',
    // The popup is as wide as its longest label (`width="max-content"`): at
    // least 12rem, a label reads on one line up to 20rem and only then wraps.
    menu: 'action-menu-menu min-w-48 max-w-80',
    root: 'action-menu inline-flex shrink-0 items-center',
    trigger: 'action-menu-trigger',
  },
  variants: {
    as: {
      buttons: {
        root: 'gap-2',
      },
      dropdown: {},
    },
  },
})

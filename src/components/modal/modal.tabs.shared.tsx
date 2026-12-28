import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
} from 'react'
import { createPortal } from 'react-dom'

import type { DialogName } from './modal.shared'

/**
 * The tab rail Modal and Sheet hold in their header.
 *
 * A dialog's tabs are written where their panels are, which is usually deep in
 * its body: a settings section owns its Tabs, not the dialog around it. The
 * body scrolls, so a rail left there scrolls away with the first panel. The
 * dialog's `Tabs` part carries the rail to the header instead: it is drawn
 * through a portal in a row the header opens under the title, and stays a
 * child of the Tabs it was written in, so its keyboard, its panels and its
 * state are untouched. A dialog without tabs renders the DOM it always did.
 */

type DialogTabsContextValue = {
  ask: () => () => void // asks the header for its row; the return gives it back
  hasHeader: boolean
  offer: () => () => void // a header says it is there; the return takes it back
  row: HTMLElement | null // the header's row, once drawn
  setRow: (row: HTMLElement | null) => void
  wanted: boolean // whether anything in the dialog has tabs to show
}

const OUTSIDE: DialogTabsContextValue = {
  ask: () => () => undefined,
  hasHeader: false,
  offer: () => () => undefined,
  row: null,
  setRow: () => undefined,
  wanted: false,
}

const DialogTabsContext = createContext(OUTSIDE)

/**
 * The utilities each dialog's slot table writes beside its own slot class. A
 * line rail draws its own rule: under a bordered header it would be a second
 * one, so the header's rule serves both and the active tab's mark sits on it.
 * Whatever else is a row of tabs (pills, filters) keeps the header's own
 * distance from the rule.
 */
export const dialogTabsUtilities = {
  header: 'pb-3',
  headerBordered: 'border-b-0',
  row: 'shrink-0 px-5 pb-4 has-[.tabs-list[data-variant=line]]:pb-0',
  rowBordered:
    'border-border border-b [&_.tabs-list[data-variant=line]]:border-b-0',
} as const

/** How many are there now, and the pair of calls each one makes to be counted. */
function useCount(): [number, () => () => void] {
  const [count, setCount] = useState(0)
  const enter = useCallback(() => {
    setCount((current) => current + 1)

    return () => setCount((current) => current - 1)
  }, [])

  return [count, enter]
}

/** One per dialog: what its header and the tabs in it say to each other. */
export function DialogTabsProvider({ children }: PropsWithChildren) {
  const [askers, ask] = useCount()
  const [headers, offer] = useCount()
  const [row, setRow] = useState<HTMLElement | null>(null)
  const value = useMemo<DialogTabsContextValue>(
    () => ({
      ask,
      hasHeader: headers > 0,
      offer,
      row,
      setRow,
      wanted: askers > 0,
    }),
    [ask, askers, headers, offer, row],
  )

  return (
    <DialogTabsContext.Provider value={value}>
      {children}
    </DialogTabsContext.Provider>
  )
}

/** For the header: whether to open a row of tabs under the title, and its ref. */
export function useDialogTabsRow() {
  const { offer, setRow, wanted } = useContext(DialogTabsContext)

  useLayoutEffect(offer, [offer])

  return {
    setRow,
    wanted,
  }
}

type DialogTabsProps = {
  name: DialogName
}

/**
 * The rail itself, in the header's row. A panel opened from halfway down the
 * one before it starts at its top: with the rail always at hand, the body is
 * no longer where the reader had to be to change tab.
 */
export function DialogTabs({
  children,
  name,
}: PropsWithChildren<DialogTabsProps>) {
  const { ask, hasHeader, row } = useContext(DialogTabsContext)
  const [asked, setAsked] = useState(false)

  useLayoutEffect(() => {
    setAsked(true)

    return ask()
  }, [ask])

  useLayoutEffect(() => {
    if (!row) {
      return
    }

    const changed = new MutationObserver((mutations) => {
      const selected = mutations.some(
        ({ target }) =>
          target instanceof Element &&
          target.getAttribute('aria-selected') === 'true',
      )
      const body = row.parentElement?.querySelector(
        `[data-testid="${name}-body"]`,
      )

      if (selected && body) {
        body.scrollTop = 0
      }
    })

    changed.observe(row, {
      attributeFilter: ['aria-selected'],
      subtree: true,
    })

    return () => changed.disconnect()
  }, [name, row])

  if (row) {
    return createPortal(children, row)
  }

  // Drawn in one place only, before the first paint: a rail mounted in the body
  // and then moved would mount its tabs twice, and Tabs drops the selected one
  // when its tab leaves. With no header to wait for, it stays where it is.
  return asked && !hasHeader ? children : null
}

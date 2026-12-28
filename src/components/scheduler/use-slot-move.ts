import {
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'

import type { SchedulerMove, SchedulerSlot } from './scheduler.types'

/** How far a pressed pointer travels before the press is a drag, in pixels. */
const DRAG_THRESHOLD = 4

/** A place in the drawing. In the month every day is a column of one row. */
export type SchedulerCell = {
  column: number
  row: number
}

type SlotMove = {
  mode: 'keyboard' | 'pointer'
  origin: SchedulerCell // the cell it was taken by
  slot: SchedulerSlot
  target: SchedulerCell
}

type PendingDrag = {
  origin: SchedulerCell
  slot: SchedulerSlot
  x: number
  y: number
}

type SlotMoveOptions = {
  /** Says in the live region where the slot would land, or that it went back. */
  announce: (text: string) => void
  canceledText: string
  describe: (slot: SchedulerSlot, move: SchedulerMove) => string
  /** What to focus when the slot moved to a place where it is not drawn. */
  fallbackFocus?: (target: SchedulerCell) => string
  onSlotMove?: (move: SchedulerMove) => void
  /** What the drawing shows now: a move does not outlive it. */
  range: string
  /** The nearest cell the slot may be taken to. */
  resolveCell: (
    slot: SchedulerSlot,
    origin: SchedulerCell,
    target: SchedulerCell,
  ) => SchedulerCell
  resolveMove: (
    slot: SchedulerSlot,
    origin: SchedulerCell,
    target: SchedulerCell,
  ) => SchedulerMove
  slots: SchedulerSlot[]
  /** The cell an arrow key leads to. */
  step: (cell: SchedulerCell, key: string) => SchedulerCell
}

function isSameCell(first: SchedulerCell, second: SchedulerCell) {
  return first.column === second.column && first.row === second.row
}

/** The cell drawn under a point, below whatever is laid over it. */
function cellAt(x: number, y: number): SchedulerCell | null {
  for (const element of document.elementsFromPoint?.(x, y) ?? []) {
    const cell = (element as HTMLElement).dataset?.schedulerCell

    if (cell) {
      const [column = 0, row = 0] = cell.split(':').map(Number)

      return {
        column,
        row,
      }
    }
  }

  return null
}

/**
 * Moves a slot by drag or by keyboard. It holds where the slot was taken and
 * where it is now; the view turns the two into dates. Nothing is written: the
 * end of a move is one call to `onSlotMove`.
 */
export function useSlotMove(options: SlotMoveOptions) {
  const optionsRef = useRef(options)
  optionsRef.current = options

  const [current, setCurrent] = useState<SlotMove | null>(null)
  const currentRef = useRef(current)
  const pendingRef = useRef<PendingDrag | null>(null)
  const ignoreClickRef = useRef(false)
  const draggedRef = useRef(false)
  const swallowedKeyRef = useRef<string | null>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const droppedRef = useRef<{
    element: Element | null
    slot: SchedulerSlot
    target: SchedulerCell
  } | null>(null)
  const takenFromRef = useRef<Element | null>(null)

  const update = (next: SlotMove | null) => {
    currentRef.current = next
    setCurrent(next)

    if (next) {
      const { announce, describe, resolveMove } = optionsRef.current

      announce(
        describe(next.slot, resolveMove(next.slot, next.origin, next.target)),
      )
    }
  }

  const take = (
    slot: SchedulerSlot,
    origin: SchedulerCell,
    mode: SlotMove['mode'],
  ) => {
    update({
      mode,
      origin,
      slot,
      target: origin,
    })
  }

  const moveTo = (cell: SchedulerCell) => {
    const move = currentRef.current

    if (!move) {
      return
    }

    const target = optionsRef.current.resolveCell(move.slot, move.origin, cell)

    if (!isSameCell(target, move.target)) {
      update({
        ...move,
        target,
      })
    }
  }

  const cancel = () => {
    update(null)
    optionsRef.current.announce(optionsRef.current.canceledText)
  }

  const drop = () => {
    const move = currentRef.current

    if (!move) {
      return
    }

    const { onSlotMove, resolveMove, slots } = optionsRef.current
    const isStillThere = slots.some((slot) => slot.id === move.slot.id)

    if (!isStillThere || isSameCell(move.origin, move.target)) {
      cancel()
      return
    }

    if (move.mode === 'keyboard') {
      droppedRef.current = {
        element: document.activeElement,
        slot: move.slot,
        target: move.target,
      }
    }

    update(null)
    onSlotMove?.(resolveMove(move.slot, move.origin, move.target))
  }

  const handlers = {
    cancel,
    drop,
    moveTo,
    take,
  }
  const handlersRef = useRef(handlers)
  handlersRef.current = handlers

  // The pointer is followed on the document: a drag may leave the slot, the
  // grid and the page before it ends. So is the keyboard, ahead of the slot,
  // or Enter would open the slot it is meant to drop.
  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      const pending = pendingRef.current

      // The button was let go where no one could hear it.
      if (event.buttons === 0) {
        pendingRef.current = null

        if (currentRef.current?.mode === 'pointer') {
          handlersRef.current.cancel()
        }

        return
      }

      if (
        pending &&
        Math.hypot(event.clientX - pending.x, event.clientY - pending.y) >
          DRAG_THRESHOLD
      ) {
        pendingRef.current = null
        draggedRef.current = true
        handlersRef.current.take(pending.slot, pending.origin, 'pointer')
      }
    }

    const handlePointerUp = () => {
      pendingRef.current = null

      if (draggedRef.current) {
        // The click that follows the release belongs to the drag, even to one
        // that was canceled on the way.
        draggedRef.current = false
        ignoreClickRef.current = true
        setTimeout(() => {
          ignoreClickRef.current = false
        })

        if (currentRef.current?.mode === 'pointer') {
          handlersRef.current.drop()
        }
      }
    }

    const handlePointerCancel = () => {
      pendingRef.current = null
      draggedRef.current = false

      if (currentRef.current) {
        handlersRef.current.cancel()
      }
    }

    const handlePointerDown = () => {
      draggedRef.current = false
      droppedRef.current = null

      if (currentRef.current?.mode === 'keyboard') {
        handlersRef.current.cancel()
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const move = currentRef.current

      if (!move) {
        droppedRef.current = null
        return
      }

      // Focus went elsewhere, to a field or a dialog: the keys are for it.
      const isElsewhere =
        event.target instanceof Element &&
        event.target !== document.body &&
        event.target !== takenFromRef.current &&
        !bodyRef.current?.contains(event.target)

      if (event.key === 'Tab' || (move.mode === 'keyboard' && isElsewhere)) {
        handlersRef.current.cancel()
        return
      }

      const isKeyboard = move.mode === 'keyboard'

      if (event.key === 'Escape') {
        handlersRef.current.cancel()
      } else if (isKeyboard && (event.key === 'Enter' || event.key === ' ')) {
        handlersRef.current.drop()
      } else if (isKeyboard && event.key.startsWith('Arrow')) {
        handlersRef.current.moveTo(
          optionsRef.current.step(move.target, event.key),
        )
      } else {
        return
      }

      // A button fires on the release of Space, after its press was handled.
      swallowedKeyRef.current = event.key
      event.preventDefault()
      event.stopPropagation()
    }

    const handleKeyUp = (event: KeyboardEvent) => {
      if (swallowedKeyRef.current === event.key) {
        swallowedKeyRef.current = null
        event.preventDefault()
        event.stopPropagation()
      }
    }

    document.addEventListener('pointermove', handlePointerMove)
    document.addEventListener('pointerup', handlePointerUp)
    document.addEventListener('pointercancel', handlePointerCancel)
    document.addEventListener('pointerdown', handlePointerDown, true)
    document.addEventListener('keydown', handleKeyDown, true)
    document.addEventListener('keyup', handleKeyUp, true)

    return () => {
      document.removeEventListener('pointermove', handlePointerMove)
      document.removeEventListener('pointerup', handlePointerUp)
      document.removeEventListener('pointercancel', handlePointerCancel)
      document.removeEventListener('pointerdown', handlePointerDown, true)
      document.removeEventListener('keydown', handleKeyDown, true)
      document.removeEventListener('keyup', handleKeyUp, true)
    }
  }, [])

  // Accepted, the slot is drawn anew where it landed: focus goes along with it.
  useLayoutEffect(() => {
    const dropped = droppedRef.current

    if (!dropped) {
      return
    }

    const landed = options.slots.find((slot) => slot.id === dropped.slot.id)
    const isAnswered =
      landed?.startsAt.getTime() !== dropped.slot.startsAt.getTime() ||
      landed?.endsAt.getTime() !== dropped.slot.endsAt.getTime() ||
      landed?.resourceId !== dropped.slot.resourceId

    if (!isAnswered) {
      return
    }

    droppedRef.current = null

    const focused = document.activeElement

    if (focused === document.body || focused === dropped.element) {
      const find = (selector?: string) =>
        selector
          ? bodyRef.current?.querySelector<HTMLElement>(selector)
          : undefined
      const next =
        find(`[data-slot-id="${CSS.escape(dropped.slot.id)}"]`) ??
        find(options.fallbackFocus?.(dropped.target))

      next?.focus()
    }
  })

  // Focus was taken off the slot before the answer came: it is not called back.
  useEffect(() => {
    const handleFocusOut = () => {
      queueMicrotask(() => {
        const dropped = droppedRef.current

        if (
          dropped?.element?.isConnected &&
          document.activeElement !== dropped.element
        ) {
          droppedRef.current = null
        }
      })
    }

    document.addEventListener('focusout', handleFocusOut)

    return () => document.removeEventListener('focusout', handleFocusOut)
  }, [])

  // The slot being moved is gone: so is its move.
  useEffect(() => {
    const move = currentRef.current

    if (move && !options.slots.some((slot) => slot.id === move.slot.id)) {
      currentRef.current = null
      setCurrent(null)
    }
  }, [options.slots])

  // Another range is on screen: the cells the move counted on are gone.
  useEffect(() => {
    pendingRef.current = null
    currentRef.current = null
    setCurrent(null)
  }, [options.range])

  const isMovable = (slot: SchedulerSlot) =>
    Boolean(options.onSlotMove) && slot.movable !== false

  return {
    bodyRef,
    isMovable,
    move: current
      ? options.resolveMove(current.slot, current.origin, current.target)
      : null,
    movingSlot: current?.slot ?? null,
    onCellEnter: (cell: SchedulerCell) => {
      if (currentRef.current?.mode === 'pointer') {
        moveTo(cell)
      }
    },
    onSlotKeyDown: (
      event: ReactKeyboardEvent,
      slot: SchedulerSlot,
      origin: SchedulerCell,
    ) => {
      const hasModifier = event.altKey || event.ctrlKey || event.metaKey

      if (event.key.toLowerCase() === 'm' && !hasModifier) {
        event.preventDefault()
        takenFromRef.current = event.currentTarget
        take(slot, origin, 'keyboard')
      }
    },
    onSlotPointerDown: (
      event: ReactPointerEvent,
      slot: SchedulerSlot,
      origin: SchedulerCell,
    ) => {
      // A finger on a slot scrolls the page; it does not move the slot.
      if (
        event.button !== 0 ||
        event.ctrlKey ||
        event.pointerType === 'touch'
      ) {
        return
      }

      // A pen would keep every event on the slot it pressed.
      if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }

      // In a popup, the cell under the pointer is not the one of the slot.
      const pressed = bodyRef.current?.contains(event.currentTarget)
        ? cellAt(event.clientX, event.clientY)
        : null

      pendingRef.current = {
        origin: pressed ?? origin,
        slot,
        x: event.clientX,
        y: event.clientY,
      }
    },
    shouldIgnoreClick: () => ignoreClickRef.current,
    target: current?.target ?? null,
  }
}

export type SchedulerMover = ReturnType<typeof useSlotMove>

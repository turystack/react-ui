import type { Dialog } from '@base-ui/react/dialog'
import {
  createContext,
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useState,
} from 'react'

import type { SheetSide, SheetSize } from './sheet.types'

type SheetLayer = {
  dims: boolean // paints a scrim, so the ones over it need not
  id: string
  path: readonly string[] // the sheets it was written inside, outermost first
  side: SheetSide
  size: SheetSize | undefined
}

type SheetPile = {
  enter: (layer: SheetLayer) => void
  layers: readonly SheetLayer[] // the open sheets, from the bottom up
  leave: (id: string) => void
}

export type SheetStackScope = SheetPile & {
  open: boolean // false once the sheet that holds this scope starts to close
  path: readonly string[]
  side: SheetSide | undefined // undefined in a Sheet.Stack, which takes any side
}

export type SheetLayerPosition = {
  coveredBy: readonly (SheetSize | undefined)[] // sizes of the sheets over this one, nearest first
  over: boolean // one under it already dims the page
}

/**
 * The pile a stacked sheet joins. Whatever else covers the page (a Modal, a
 * Confirm, a sheet that is not stacked) hands its content `null`, so a sheet
 * opened from there starts a pile of its own, with its own scrim.
 */
export const SheetStackContext = createContext<SheetStackScope | null>(null)

/** One and the same array, so that a pile that moves does not make its sheets enter it again. */
export const NO_ANCESTORS: readonly string[] = []

/** An ancestor goes under its descendants even when they opened in the same commit, and so registered first. */
function placed(
  layers: readonly SheetLayer[],
  layer: SheetLayer,
): readonly SheetLayer[] {
  if (layers.some(({ id }) => id === layer.id)) {
    return layers.map((current) => (current.id === layer.id ? layer : current))
  }

  const descendant = layers.findIndex(({ path }) => path.includes(layer.id))
  const position = descendant === -1 ? layers.length : descendant

  return [...layers.slice(0, position), layer, ...layers.slice(position)]
}

export function useSheetPile(): SheetPile {
  const [layers, setLayers] = useState<readonly SheetLayer[]>([])
  const enter = useCallback((layer: SheetLayer) => {
    setLayers((current) => placed(current, layer))
  }, [])
  const leave = useCallback((left: string) => {
    setLayers((current) => current.filter(({ id }) => id !== left))
  }, [])

  return useMemo(
    () => ({
      enter,
      layers,
      leave,
    }),
    [enter, layers, leave],
  )
}

/** Sheets side by side in a Sheet.Stack all hear Escape: only the top one answers it. */
export function yieldsToCover(
  { coveredBy }: SheetLayerPosition,
  details: Dialog.Root.ChangeEventDetails,
): boolean {
  const dismissed =
    details.reason === 'escape-key' || details.reason === 'outside-press'

  if (coveredBy.length === 0 || !dismissed) {
    return false
  }

  details.cancel()

  return true
}

type SheetLayerInput = {
  modal: boolean
  open: boolean | undefined
  side: SheetSide
  size: SheetSize | undefined
  stacked: boolean
}

/**
 * Where a sheet stands among the open ones of its pile, and the scope its own
 * content stacks in. Layout effects, so the sheets under it move in the very
 * frame it opens or starts to close.
 */
export function useSheetLayer({
  modal,
  open,
  side,
  size,
  stacked,
}: SheetLayerInput) {
  const id = useId()
  const own = useSheetPile()
  const around = useContext(SheetStackContext)
  const stacks = stacked && (side === 'left' || side === 'right')
  const joined =
    stacks && (around?.side === undefined || around.side === side)
      ? around
      : null
  const { enter, layers, leave } = joined ?? own
  const path = joined?.path ?? NO_ANCESTORS
  const innerPath = useMemo(() => [...path, id], [id, path])
  // The sheet it was written inside is leaving: it leaves along with it.
  const shownOpen = joined?.open === false ? false : open
  const counts = stacks && shownOpen === true

  useLayoutEffect(() => {
    if (counts) {
      enter({
        dims: modal,
        id,
        path,
        side,
        size,
      })
    }
  }, [counts, enter, id, modal, path, side, size])

  useLayoutEffect(() => {
    if (counts) {
      return () => leave(id)
    }
  }, [counts, id, leave])

  const position = useMemo<SheetLayerPosition>(() => {
    if (!counts) {
      return {
        coveredBy: [],
        over: false,
      }
    }

    const alike = layers.filter((layer) => layer.side === side)
    const mine = alike.findIndex((layer) => layer.id === id)
    const below = mine === -1 ? alike : alike.slice(0, mine)

    return {
      coveredBy:
        mine === -1 ? [] : alike.slice(mine + 1).map((layer) => layer.size),
      over: below.some(({ dims }) => dims),
    }
  }, [counts, id, layers, side])

  const scope = useMemo<SheetStackScope | null>(
    () =>
      stacks
        ? {
            enter,
            layers,
            leave,
            open: counts,
            path: innerPath,
            side,
          }
        : null,
    [counts, enter, innerPath, layers, leave, side, stacks],
  )

  return {
    open: shownOpen,
    position,
    scope,
    stacks,
  }
}

import { type RefObject, useEffect, useRef, useState } from 'react'

/**
 * `idle` is what the server draws, before any script ran; `waiting` is an
 * element the page is watching; `shown` is one that has come into view, and it
 * stays that way.
 */
export type InViewState = 'idle' | 'waiting' | 'shown'

type InViewOptions = {
  enabled?: boolean // false reports it shown from the first render
  group?: object // elements of one group that arrive together are counted
}

type Watched = {
  group?: object
  onShow: (index: number) => void
}

/** How much has to be on screen: of the element, or of the screen when the element is taller. */
const VISIBLE_SHARE = 0.2

const THRESHOLDS = [0, 0.01, 0.02, 0.05, 0.1, VISIBLE_SHARE]

const watched = new Map<Element, Watched>()

let observer: IntersectionObserver | null = null

function hasArrived(entry: IntersectionObserverEntry) {
  if (!entry.isIntersecting) {
    return false
  }

  const screen = entry.rootBounds?.height ?? window.innerHeight

  return (
    entry.intersectionRatio >= VISIBLE_SHARE ||
    entry.intersectionRect.height >= screen * VISIBLE_SHARE
  )
}

function inDocumentOrder(
  first: IntersectionObserverEntry,
  second: IntersectionObserverEntry,
) {
  const position = first.target.compareDocumentPosition(second.target)

  return position & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
}

function handleEntries(entries: IntersectionObserverEntry[]) {
  const counts = new Map<object, number>()

  for (const { target } of entries.filter(hasArrived).sort(inDocumentOrder)) {
    const item = watched.get(target)

    if (!item) {
      continue
    }

    const index = item.group ? (counts.get(item.group) ?? 0) : 0

    if (item.group) {
      counts.set(item.group, index + 1)
    }

    unwatch(target)
    item.onShow(index)
  }
}

function watch(element: Element, item: Watched) {
  observer ??= new IntersectionObserver(handleEntries, {
    threshold: THRESHOLDS,
  })
  watched.set(element, item)
  observer.observe(element)
}

function unwatch(element: Element) {
  if (!watched.delete(element)) {
    return
  }

  observer?.unobserve(element)

  if (watched.size === 0) {
    observer?.disconnect()
    observer = null
  }
}

/** The stylesheet's failsafe already showed it, because the scripts were late. */
function wasShownWithoutScripts(element: Element) {
  return (
    element
      .getAnimations?.({
        subtree: true,
      })
      .some(
        (animation) =>
          animation.playState === 'finished' &&
          (animation as CSSAnimation).animationName === 'reveal-failsafe',
      ) ?? false
  )
}

/**
 * Whether an element has come into view, once. One observer serves the page,
 * so elements that arrive in the same moment are told their order in the group.
 */
export function useInView<T extends Element>({
  enabled = true,
  group,
}: InViewOptions = {}): {
  index: number
  ref: RefObject<T | null>
  state: InViewState
} {
  const ref = useRef<T>(null)
  const [arrival, setArrival] = useState<{
    index: number
    state: InViewState
  }>({
    index: 0,
    state: 'idle',
  })
  const isShown = arrival.state === 'shown'

  useEffect(() => {
    const element = ref.current

    if (!enabled || !element || isShown) {
      return
    }

    if (
      typeof IntersectionObserver === 'undefined' ||
      wasShownWithoutScripts(element)
    ) {
      setArrival({
        index: 0,
        state: 'shown',
      })

      return
    }

    setArrival({
      index: 0,
      state: 'waiting',
    })
    watch(element, {
      group,
      onShow: (index) =>
        setArrival({
          index,
          state: 'shown',
        }),
    })

    return () => unwatch(element)
  }, [enabled, group, isShown])

  return {
    index: arrival.index,
    ref,
    state: enabled ? arrival.state : 'shown',
  }
}

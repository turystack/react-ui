/**
 * The element a node actually scrolls in: the nearest ancestor whose computed
 * overflow scrolls. `null` means the window.
 *
 * Shared by AnchorNav (scroll spy) and List (infinite sentinel): an
 * IntersectionObserver rooted on the viewport misreads everything inside a
 * pane that scrolls on its own — a modal body, a layout column — because the
 * viewport never sees the pane's hidden content move, so its `rootMargin`
 * cannot reach past the pane's edge.
 *
 * `overflowing` also requires the ancestor's content to exceed its height.
 * An ancestor marked `overflow: auto` that grows with its content (no height
 * bound) never scrolls, and an observer rooted on it would see every target as
 * visible because an element root is not clipped by the viewport.
 */
export function scrollContainer(
  node: Element | null,
  { overflowing = false }: { overflowing?: boolean } = {},
): HTMLElement | null {
  let element = node?.parentElement ?? null

  while (
    element &&
    element !== document.body &&
    element !== document.documentElement
  ) {
    const { overflow, overflowY } = window.getComputedStyle(element)

    const scrollsOnItsOwn = /(auto|scroll|overlay)/.test(
      `${overflowY} ${overflow}`,
    )

    const qualifies =
      scrollsOnItsOwn &&
      (!overflowing || element.scrollHeight > element.clientHeight)

    if (qualifies) {
      return element
    }

    element = element.parentElement
  }

  return null
}

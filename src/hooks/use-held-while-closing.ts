import { useRef } from 'react'

/**
 * What a surface shows, kept still from the moment it starts to close.
 *
 * A dialog fades or slides out after `open` turns false, and what closed it is
 * usually what fed it: the wizard goes back to its first step, the record's id
 * leaves the URL, the challenge forgets its answer. Painted live, that new
 * content is what the reader sees leaving. Held, the surface leaves as it was,
 * and reads the live value again the next time it opens.
 *
 * `open` undefined is an uncontrolled surface: nothing tells it apart from an
 * open one, so it stays live.
 */
export function useHeldWhileClosing<T>(open: boolean | undefined, value: T): T {
  const held = useRef(value)

  if (open !== false) {
    held.current = value
  }

  return held.current
}

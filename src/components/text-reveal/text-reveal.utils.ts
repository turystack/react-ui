import {
  Children,
  cloneElement,
  isValidElement,
  type PropsWithChildren,
  type ReactNode,
} from 'react'

type DrawWord = (word: ReactNode, key: number) => ReactNode

/** Draws each word of a text, inside the markup the text already has. */
export function splitWords(text: ReactNode, drawWord: DrawWord): ReactNode {
  return Children.map(text, (child) => {
    if (typeof child === 'string' || typeof child === 'number') {
      return String(child)
        .split(/(\s+)/)
        .filter((part) => part !== '')
        .map((part, index) =>
          part.trim() === '' ? part : drawWord(part, index),
        )
    }

    if (!isValidElement<PropsWithChildren>(child) || child.type === 'br') {
      return child
    }

    const { children } = child.props

    if (children === undefined || typeof children === 'function') {
      return drawWord(child, 0)
    }

    return cloneElement(child, undefined, splitWords(children, drawWord))
  })
}

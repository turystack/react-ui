import type { ChainedCommands } from '@tiptap/core'
import { TextSelection, type Transaction } from '@tiptap/pm/state'

/**
 * What a format of a whole block does to a paragraph of several lines.
 *
 * A text written before the editor existed is often one paragraph with a line
 * break after each line. "Title" on its first line means that line, and "list"
 * over four lines means four items — not the paragraph as one block. So the
 * lines the selection touches become paragraphs of their own first.
 */
function isolateLines(transaction: Transaction) {
  const { anchor, from, head, to } = transaction.selection
  const breaks: number[] = []

  transaction.doc.nodesBetween(from, to, (node, position) => {
    if (!node.isTextblock) {
      return true
    }

    const own: number[] = []

    node.forEach((child, offset) => {
      if (child.type.name === 'hardBreak') {
        own.push(position + 1 + offset)
      }
    })

    // The break before the first line touched, the ones between, and the one after.
    const before = own.filter((at) => at < from).at(-1)
    const after = own.find((at) => at >= to)

    breaks.push(
      ...own.filter(
        (at) => at === before || at === after || (at >= from && at < to),
      ),
    )

    return false
  })

  if (breaks.length === 0) {
    return
  }

  for (const at of [...breaks].reverse()) {
    transaction.delete(at, at + 1).split(at)
  }

  // A split takes one place more than the break it replaces. Counted by hand:
  // the engine would carry the end of a line over to the line after it.
  const placeOf = (position: number) =>
    position + breaks.filter((at) => at < position).length

  transaction.setSelection(
    TextSelection.create(transaction.doc, placeOf(anchor), placeOf(head)),
  )
}

function byLine(chain: ChainedCommands): ChainedCommands {
  return chain.command(({ tr }) => {
    isolateLines(tr)

    return true
  })
}

export type RichTextLevel = 1 | 2 | 3

export function setTitle(
  chain: ChainedCommands,
  level: RichTextLevel,
): ChainedCommands {
  return byLine(chain).setHeading({ level })
}

export function toggleTitle(
  chain: ChainedCommands,
  level: RichTextLevel,
): ChainedCommands {
  return byLine(chain).toggleHeading({ level })
}

export function toggleBullets(chain: ChainedCommands): ChainedCommands {
  return byLine(chain).toggleBulletList()
}

export function toggleNumbers(chain: ChainedCommands): ChainedCommands {
  return byLine(chain).toggleOrderedList()
}

import type { JSONContent } from '@tiptap/core'
import type { Node } from '@tiptap/pm/model'

import {
  type RichTextBlock,
  type RichTextSpan,
  readRichText,
  safeHref,
} from '@/components/rich-text/rich-text.utils'

import { writeRichText } from './rich-text-input.utils'

/**
 * Between the Markdown blocks and the editor's document. The engine speaks
 * its own JSON; nothing outside this file knows its node names.
 */

function nodesOf(spans: RichTextSpan[], bold = false): JSONContent[] {
  return spans.map((span): JSONContent => {
    if (span.type === 'break') {
      return { type: 'hardBreak' }
    }

    const marks: NonNullable<JSONContent['marks']> = []

    if (span.href !== undefined) {
      marks.push({ attrs: { href: span.href }, type: 'link' })
    }
    if (span.bold || bold) {
      marks.push({ type: 'bold' })
    }
    if (span.italic) {
      marks.push({ type: 'italic' })
    }

    return { marks, text: span.text, type: 'text' }
  })
}

/** An item starts with a paragraph; a title there keeps its weight. */
function itemNodes(item: RichTextBlock[]): JSONContent[] {
  const [first, ...rest] = item

  if (first?.type === 'heading') {
    return [
      { content: nodesOf(first.content, true), type: 'paragraph' },
      ...rest.map(nodeOf),
    ]
  }

  return first?.type === 'paragraph'
    ? item.map(nodeOf)
    : [{ type: 'paragraph' }, ...item.map(nodeOf)]
}

function nodeOf(block: RichTextBlock): JSONContent {
  switch (block.type) {
    case 'divider':
      return { type: 'horizontalRule' }
    case 'heading':
      return {
        attrs: { level: block.level },
        content: nodesOf(block.content),
        type: 'heading',
      }
    case 'list':
      return {
        ...(block.ordered ? { attrs: { start: block.start } } : {}),
        content: block.items.map((item) => ({
          content: itemNodes(item),
          type: 'listItem',
        })),
        type: block.ordered ? 'orderedList' : 'bulletList',
      }
    case 'quote':
      return {
        content:
          block.content.length === 0
            ? [{ type: 'paragraph' }]
            : block.content.map(nodeOf),
        type: 'blockquote',
      }
    default:
      return { content: nodesOf(block.content), type: 'paragraph' }
  }
}

/** The editor's document for a Markdown text. */
export function documentOf(value: string | null | undefined): JSONContent {
  const content = readRichText(value).map(nodeOf)

  return {
    content: content.length === 0 ? [{ type: 'paragraph' }] : content,
    type: 'doc',
  }
}

/**
 * The document of a plain text that is pasted. A piece of a line keeps the
 * spaces around it: they part it from the words it is pasted between.
 */
export function pastedDocumentOf(text: string): JSONContent {
  // Blank lines at the start only say that a new block begins.
  const document = documentOf(text.replace(/^(?:[ \t]*\r?\n)+/, '\n'))
  const [only, ...others] = document.content ?? []

  if (others.length > 0 || only?.type !== 'paragraph' || /[\r\n]/.test(text)) {
    return document
  }

  const spaces = [/^\s*/, /\s*$/].map((edge) => edge.exec(text)?.[0] ?? '')
  const [before, after] = spaces.map((space) =>
    space === '' ? [] : [{ text: space, type: 'text' }],
  )

  return {
    content: [
      {
        content: [...(before ?? []), ...(only.content ?? []), ...(after ?? [])],
        type: 'paragraph',
      },
    ],
    type: 'doc',
  }
}

function spansOf(nodes: JSONContent[] = []): RichTextSpan[] {
  return nodes.map((node): RichTextSpan => {
    if (node.type === 'hardBreak') {
      return { type: 'break' }
    }

    const marks = node.marks ?? []

    return {
      bold: marks.some((mark) => mark.type === 'bold'),
      href: safeHref(marks.find((mark) => mark.type === 'link')?.attrs?.href),
      italic: marks.some((mark) => mark.type === 'italic'),
      text: node.text ?? '',
      type: 'text',
    }
  })
}

function blocksOf(nodes: JSONContent[] = []): RichTextBlock[] {
  return nodes.map((node): RichTextBlock => {
    switch (node.type) {
      case 'blockquote':
        return { content: blocksOf(node.content), type: 'quote' }
      case 'bulletList':
      case 'orderedList':
        return {
          items: (node.content ?? []).map((item) => blocksOf(item.content)),
          ordered: node.type === 'orderedList',
          start: node.attrs?.start ?? 1,
          type: 'list',
        }
      case 'heading':
        return {
          content: spansOf(node.content),
          level: node.attrs?.level ?? 1,
          type: 'heading',
        }
      case 'horizontalRule':
        return { type: 'divider' }
      default:
        return { content: spansOf(node.content), type: 'paragraph' }
    }
  })
}

/** The Markdown of the editor's document. */
export function markdownOf(document: JSONContent): string {
  return writeRichText(blocksOf(document.content))
}

/** The block each node of a document stands for; a node never changes. */
const known = new WeakMap<Node, RichTextBlock[]>()

/**
 * The Markdown of a document being written. A key changes one block of it, so
 * the others are not read again: a contract of fifty pages types like a line.
 */
export function markdownIn(document: Node): string {
  return writeRichText(
    document.children.flatMap((node) => {
      const blocks = known.get(node) ?? blocksOf([node.toJSON()])

      known.set(node, blocks)

      return blocks
    }),
  )
}

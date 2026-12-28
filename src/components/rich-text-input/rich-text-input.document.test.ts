import { describe, expect, it } from 'vitest'

import {
  documentOf,
  markdownOf,
  pastedDocumentOf,
} from './rich-text-input.document'

describe('documentOf and markdownOf', () => {
  it.each([
    '# Title\n\nOne **two** *three* ***four*** [five](https://x.com)\nsix',
    '3. a\n4. b\n   - c\n\n   d',
    '> a\n>\n> 1. b\n\n---\n\nc',
    'a\n\n\nb',
  ])('are the two ways of one road: %j', (value) => {
    expect(markdownOf(documentOf(value))).toBe(value)
  })

  it('gives an empty text a paragraph to write in', () => {
    expect(documentOf(null)).toEqual({
      content: [{ type: 'paragraph' }],
      type: 'doc',
    })
    expect(markdownOf(documentOf(null))).toBe('')
  })

  it('keeps the weight of a title an item starts with', () => {
    expect(markdownOf(documentOf('1. # Scope\n2. Terms'))).toBe(
      '1. **Scope**\n2. Terms',
    )
  })

  it('leaves out an address no link may open, however it got there', () => {
    expect(
      markdownOf({
        content: [
          {
            content: [
              {
                marks: [
                  { attrs: { href: 'javascript:alert(1)' }, type: 'link' },
                ],
                text: 'tap',
                type: 'text',
              },
            ],
            type: 'paragraph',
          },
        ],
        type: 'doc',
      }),
    ).toBe('tap')
  })
})

describe('pastedDocumentOf', () => {
  it('keeps the spaces around a piece of a line', () => {
    expect(
      pastedDocumentOf(' **more** ').content?.[0]?.content?.map(
        (node) => node.text,
      ),
    ).toEqual([' ', 'more', ' '])
  })

  it('starts a new block at the blank lines it begins with, and only one', () => {
    expect(
      pastedDocumentOf('\n\n\n# a').content?.map((node) => node.type),
    ).toEqual(['paragraph', 'heading'])
  })

  it('reads several lines as the blocks they are', () => {
    expect(
      pastedDocumentOf('# a\n- b\n').content?.map((node) => node.type),
    ).toEqual(['heading', 'bulletList'])
  })
})

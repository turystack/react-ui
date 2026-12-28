import { describe, expect, it } from 'vitest'

import {
  type RichTextBlock,
  type RichTextSpan,
  readRichText,
} from '@/components/rich-text/rich-text.utils'

import { addressOf, writeRichText } from './rich-text-input.utils'

function text(value: string, marks: Partial<RichTextSpan> = {}): RichTextSpan {
  return {
    bold: false,
    href: undefined,
    italic: false,
    text: value,
    type: 'text',
    ...marks,
  } as RichTextSpan
}

function paragraph(...content: RichTextSpan[]): RichTextBlock {
  return { content, type: 'paragraph' }
}

const BREAK: RichTextSpan = { type: 'break' }

describe('writeRichText: a text the editor wrote comes back the same', () => {
  it.each([
    'One\nTwo',
    'One\n\n\n\nTwo',
    '# Title\n\nText with **bold**, *italic* and ***both***.',
    '1. One\n2. Two\n   - a\n   - b\n3. Three',
    '9. Nine\n10. Ten\n\n    Second paragraph',
    '- a\n\n* b',
    '1. a\n\n1) b',
    '> Quote\n> of two lines\n>\n> - with a list',
    'Above\n\n---\n\nBelow',
    'See https://shop.com/a and [how](https://shop.com/b_\\(c\\)).',
    '<mailto:ana@shop.com>',
    '$ 10 * 2, my_file_name, 1.1 Scope, "quoted" & done',
    'Name: ____ Date: ____',
    '## 1. Scope',
  ])('%j', (value) => {
    expect(writeRichText(readRichText(value))).toBe(value)
  })
})

describe('writeRichText: what was typed is never taken for a mark', () => {
  it.each([
    ['1. typed', '1\\. typed'],
    ['# typed', '\\# typed'],
    ['- typed', '\\- typed'],
    ['> typed', '\\> typed'],
    ['---', '\\---'],
    ['===', '\\==='],
    ['*typed*', '\\*typed\\*'],
    ['[a](https://x.com)', '[a\\](https\\://x.com)'],
    ['<b>a</b>', '\\<b>a\\</b>'],
    ['&lt;', '\\&lt;'],
    ['a\\b', 'a\\\\b'],
    ['`a`', '\\`a\\`'],
    ['~~a~~', '\\~\\~a\\~\\~'],
  ])('%s', (typed, written) => {
    const blocks = [paragraph(text(typed))]

    expect(writeRichText(blocks)).toBe(written)
    expect(readRichText(written)).toEqual(blocks)
  })

  it('escapes a mark that starts a line in the middle of a paragraph', () => {
    const blocks = [paragraph(text('Rules'), BREAK, text('- one'))]

    expect(writeRichText(blocks)).toBe('Rules\n\\- one')
    expect(readRichText('Rules\n\\- one')).toEqual(blocks)
  })

  it('escapes the last mark of a title that ends in one', () => {
    expect(
      writeRichText([
        { content: [text('Lessons in C #')], level: 2, type: 'heading' },
      ]),
    ).toBe('## Lessons in C \\#')
  })
})

describe('writeRichText: marks where Markdown is particular', () => {
  it('leaves the spaces around a bold text out of it', () => {
    expect(
      writeRichText([
        paragraph(text('a'), text(' bold ', { bold: true }), text('b')),
      ]),
    ).toBe('a **bold** b')
  })

  it.each([
    ['a mark glued to a word', [text('"x"', { bold: true }), text('y')]],
    [
      'an italic right after a bold',
      [text('a', { bold: true }), text('b', { italic: true }), text('c')],
    ],
    [
      'a bold across half a link',
      [
        text('x '),
        text('li', { bold: true, href: 'https://x.com' }),
        text('nk', { href: 'https://x.com' }),
      ],
    ],
    [
      'crossing marks',
      [
        text('a', { bold: true }),
        text('b', { bold: true, italic: true }),
        text('c', { italic: true }),
      ],
    ],
  ])('%s', (_, spans) => {
    const blocks = [paragraph(...spans)]

    expect(readRichText(writeRichText(blocks))).toEqual(blocks)
  })
})

describe('writeRichText: blocks', () => {
  it('writes nothing for a text with nothing in it', () => {
    expect(writeRichText([])).toBe('')
    expect(writeRichText([paragraph(), paragraph(text('  '))])).toBe('')
  })

  it('drops the empty lines at the end and keeps the ones in the middle', () => {
    expect(
      writeRichText([
        paragraph(text('a')),
        paragraph(),
        paragraph(text('b')),
        paragraph(),
      ]),
    ).toBe('a\n\n\nb')
  })

  it('writes a title of two lines as two titles', () => {
    expect(
      writeRichText([
        { content: [text('a'), BREAK, text('b')], level: 1, type: 'heading' },
      ]),
    ).toBe('# a\n\n# b')
  })

  it('keeps an empty item and an empty quote', () => {
    expect(
      writeRichText([
        {
          items: [[paragraph()], [paragraph(text('b'))]],
          ordered: true,
          start: 1,
          type: 'list',
        },
        { content: [paragraph()], type: 'quote' },
      ]),
    ).toBe('1.\n2. b\n\n>')
  })
})

/**
 * Whatever is on the page is read back with the same characters and the same
 * marks. The texts are made of the characters that Markdown gives a meaning.
 */
describe('writeRichText: any text at all', () => {
  const PIECES =
    'a|b|ç|1|2|.|)|(|[|]|*|_|#|-|+|>|<|&|`|~|!|:|/|\\|=|"|😀| | | |http://x.y|&#65;|1. |- |# |---|___|](|<b>'.split(
      '|',
    )
  const HREFS = ['https://a.b/c_(d)', 'mailto:a@b.c', 'http://x.y']

  function random(seed: number) {
    let state = seed

    return () => {
      state = (state * 1_103_515_245 + 12_345) % 2_147_483_648

      return state / 2_147_483_648
    }
  }

  function writer(next: () => number) {
    const pick = <T>(from: T[]): T =>
      from[Math.floor(next() * from.length)] as T
    const times = <T>(most: number, make: () => T): T[] =>
      Array.from({ length: 1 + Math.floor(next() * most) }, make)
    const spans = () =>
      times(5, () =>
        next() < 0.1
          ? BREAK
          : text(times(6, () => pick(PIECES)).join(''), {
              bold: next() < 0.4,
              href: next() < 0.15 ? pick(HREFS) : undefined,
              italic: next() < 0.4,
            }),
      )
    const blocks = (depth: number): RichTextBlock[] =>
      times(4, () => {
        const kind = depth > 2 ? 0 : next()

        if (kind < 0.55) {
          return paragraph(...spans())
        }
        if (kind < 0.65) {
          return { content: spans(), level: 2, type: 'heading' }
        }
        if (kind < 0.7) {
          return { type: 'divider' }
        }

        return kind < 0.8
          ? { content: blocks(depth + 1), type: 'quote' }
          : {
              items: times(3, () => [
                paragraph(...spans()),
                ...(next() < 0.4 ? blocks(depth + 1) : []),
              ]),
              ordered: next() < 0.5,
              start: pick([1, 1, 4, 9]),
              type: 'list',
            }
      })

    return () => blocks(0)
  }

  function characters(blocks: RichTextBlock[]): string {
    return blocks
      .map((block): string => {
        switch (block.type) {
          case 'divider':
            return ''
          case 'list':
            return block.items.map(characters).join('')
          case 'quote':
            return characters(block.content)
          default:
            return block.content
              .map((span) =>
                span.type === 'break'
                  ? ''
                  : [...span.text]
                      .filter((one) => one.trim() !== '')
                      .map(
                        (one) => `${one}${span.bold}${span.italic}${span.href}`,
                      )
                      .join(''),
              )
              .join('')
        }
      })
      .join('')
  }

  it('comes back whole', () => {
    const write = writer(random(7))

    for (let round = 0; round < 1500; round++) {
      const blocks = write()

      expect(characters(readRichText(writeRichText(blocks)))).toBe(
        characters(blocks),
      )
    }
  }, 30_000)
})

describe('addressOf', () => {
  it.each([
    ['https://shop.com/a', 'https://shop.com/a'],
    ['shop.com', 'https://shop.com'],
    ['www.shop.com/a?b=c', 'https://www.shop.com/a?b=c'],
    ['ana@shop.com', 'mailto:ana@shop.com'],
    ['+1 (555) 010-0000', 'tel:+15550100000'],
    ['  tel:+15550100 ', 'tel:+15550100'],
  ])('completes %s', (typed, address) => {
    expect(addressOf(typed)).toBe(address)
  })

  it.each(['', 'shop', 'javascript:alert(1)', 'two words.com', '/orders'])(
    'refuses %j',
    (typed) => {
      expect(addressOf(typed)).toBeUndefined()
    },
  )
})

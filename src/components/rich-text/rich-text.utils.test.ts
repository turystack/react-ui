import { describe, expect, it } from 'vitest'

import {
  type RichTextBlock,
  readRichText,
  richTextToPlainText,
  safeHref,
} from './rich-text.utils'

/** The blocks in a short notation, so a case reads in one line. */
function outline(blocks: RichTextBlock[]): string {
  return blocks
    .map((block): string => {
      switch (block.type) {
        case 'divider':
          return '---'
        case 'list':
          return `${block.ordered ? `ol${block.start}` : 'ul'}(${block.items.map(outline).join(' | ')})`
        case 'quote':
          return `quote(${outline(block.content)})`
        default: {
          const text = block.content
            .map((span) => {
              if (span.type === 'break') {
                return '⏎'
              }
              const marks = `${span.bold ? 'b' : ''}${span.italic ? 'i' : ''}`
              const marked = marks ? `${marks}[${span.text}]` : span.text

              return span.href ? `${marked}→${span.href}` : marked
            })
            .join('')

          return block.type === 'heading' ? `h${block.level} ${text}` : text
        }
      }
    })
    .join(' ¶ ')
}

function read(value: string) {
  return outline(readRichText(value))
}

describe('readRichText: a text written before the editor', () => {
  it.each([
    ['keeps a single line break', 'One\nTwo', 'One⏎Two'],
    ['parts paragraphs at a blank line', 'One\n\nTwo', 'One ¶ Two'],
    ['keeps each extra blank line', 'One\n\n\nTwo', 'One ¶  ¶ Two'],
    ['reads Windows line ends', 'One\r\nTwo\r\n\r\nThree', 'One⏎Two ¶ Three'],
    [
      'reads numbered lines as a list',
      '1. One\n2. Two\n3. Three',
      'ol1(One | Two | Three)',
    ],
    [
      'reads numbered lines apart as one list',
      '1. One\n\n2. Two',
      'ol1(One | Two)',
    ],
    [
      'keeps the number of an item after a paragraph',
      '1. One\n\nMore\n\n2. Two',
      'ol1(One) ¶ More ¶ ol2(Two)',
    ],
    [
      'keeps a number out of sequence',
      '1. One\n2. Two\n4. Four',
      'ol1(One | Two) ¶ ol4(Four)',
    ],
    ['reads "1. 1. 1." as one list', '1. One\n1. Two', 'ol1(One | Two)'],
    [
      'takes a line glued to an item as its own',
      '1. One\nmore of one\n2. Two',
      'ol1(One⏎more of one | Two)',
    ],
    [
      'leaves a sentence that breaks at a year alone',
      'It has worked since\n2024. Then',
      'It has worked since⏎2024. Then',
    ],
    ['leaves 1.1 as text', '1.1 Scope\n1.2 Terms', '1.1 Scope⏎1.2 Terms'],
    [
      'never loses an indented line',
      '    Indented by four\ncontinues',
      'Indented by four⏎continues',
    ],
    [
      'takes dashes under a line for a divider, not a title',
      'TERMS\n---\nText',
      'TERMS ¶ --- ¶ Text',
    ],
    [
      'leaves blanks to fill as they are',
      'Name: ____ Date: ____',
      'Name: ____ Date: ____',
    ],
    [
      'leaves arithmetic and file names alone',
      '2 * 3 * 4 in my_file_name',
      '2 * 3 * 4 in my_file_name',
    ],
  ])('%s', (_, value, expected) => {
    expect(read(value)).toBe(expected)
  })
})

describe('readRichText: what the editor writes', () => {
  it.each([
    [
      'titles, and deeper ones as the third',
      '# A\n## B\n##### C',
      'h1 A ¶ h2 B ¶ h3 C',
    ],
    ['a title with its closing marks', '## Terms ##', 'h2 Terms'],
    ['no title without a space', '#1 choice', '#1 choice'],
    [
      'bold, italic and both',
      '**a** *b* ***c*** __d__',
      'b[a] i[b] bi[c] b[d]',
    ],
    ['one mark inside the other', '**a *b* c**', 'b[a ]bi[b]b[ c]'],
    ['a mark that never closes', '**a', '**a'],
    ['escaped marks', '\\*a\\* 1\\. \\\\', '*a* 1. \\'],
    ['a slash before a line break', 'a\\\nb', 'a⏎b'],
    ['nested lists', '- a\n  - b\n    1. c\n- d', 'ul(a ¶ ul(b ¶ ol1(c)) | d)'],
    ['two marks as two lists', '- a\n\n* b', 'ul(a) ¶ ul(b)'],
    ['an item of two paragraphs', '1. a\n\n   b\n2. c', 'ol1(a ¶ b | c)'],
    ['a quote with a list in it', '> a\n>\n> - b\n\nc', 'quote(a ¶ ul(b)) ¶ c'],
    ['a divider', 'a\n\n---\n\nb', 'a ¶ --- ¶ b'],
    [
      'a link',
      '[a **b**](https://x.com/c_(d))',
      'a →https://x.com/c_(d)b[b]→https://x.com/c_(d)',
    ],
    ['a link with a title', '[a](https://x.com "T")', 'a→https://x.com'],
    [
      'an address in the text',
      'See https://x.com/a.',
      'See https://x.com/a→https://x.com/a.',
    ],
    [
      'an address in brackets',
      '(<https://x.com>)',
      '(https://x.com→https://x.com)',
    ],
    [
      'an email and a phone',
      '[a](mailto:a@x.com) [b](tel:+15550100)',
      'a→mailto:a@x.com b→tel:+15550100',
    ],
  ])('reads %s', (_, value, expected) => {
    expect(read(value)).toBe(expected)
  })
})

describe('readRichText: everything else is text', () => {
  it.each([
    '<script>alert(1)</script>',
    '<img src=x onerror=alert(1)>',
    '[a](javascript:alert(1))',
    '[a](data:text/html,x)',
    '[a](//evil.com)',
    '[a](/orders)',
    '`code` and ~~strike~~',
    '| a | b |',
  ])('%s', (value) => {
    expect(read(value)).toBe(value)
  })

  it('reads an empty text as nothing', () => {
    expect(readRichText(null)).toEqual([])
    expect(readRichText(undefined)).toEqual([])
    expect(readRichText(' \n\n ')).toEqual([])
  })

  it.each([
    ['quotes', '>'.repeat(50_000)],
    ['brackets', '[a]('.repeat(20_000)],
    ['open brackets', '['.repeat(100_000)],
    ['stars', '*a_ '.repeat(20_000)],
    ['a run of stars', '*'.repeat(100_000)],
    ['nested items', '- '.repeat(20_000)],
    ['addresses', 'http://a)'.repeat(10_000)],
  ])('is not held up by a text made of %s', (_, value) => {
    const start = performance.now()

    readRichText(value)
    expect(performance.now() - start).toBeLessThan(1500)
  })
})

describe('safeHref', () => {
  it.each([
    'https://shop.com',
    'http://shop.com/a?b=c#d',
    'mailto:ana@shop.com',
    'tel:+15550100',
  ])('lets %s through', (address) => {
    expect(safeHref(address)).toBe(address)
  })

  it.each([
    'javascript:alert(1)',
    ' JaVaScRiPt:alert(1)',
    'java\nscript:alert(1)',
    'vbscript:x',
    'data:text/html,x',
    'file:///etc/passwd',
    'https:///x',
    'https://a b',
    'https://a"onclick="x',
    'shop.com',
    '//shop.com',
    '',
  ])('refuses %j', (address) => {
    expect(safeHref(address)).toBeUndefined()
  })
})

describe('richTextToPlainText', () => {
  it('says the same without the marks', () => {
    expect(
      richTextToPlainText(
        '# Exchanges\n\nUp to **30 days**, see [how](https://x.com).\n\n1. Call\n2. Send\n   - boxed\n\n---\n\n> Thanks',
      ),
    ).toBe(
      'Exchanges\nUp to 30 days, see how.\n1. Call\n2. Send\n• boxed\nThanks',
    )
  })

  it('keeps the lines of a plain text, and nothing of an empty one', () => {
    expect(richTextToPlainText('One\nTwo')).toBe('One\nTwo')
    expect(richTextToPlainText(null)).toBe('')
  })
})

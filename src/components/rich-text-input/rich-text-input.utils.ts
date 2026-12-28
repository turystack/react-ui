import {
  type RichTextBlock,
  type RichTextSpan,
  readRichText,
  safeHref,
} from '@/components/rich-text/rich-text.utils'

/**
 * The editor's half of the rich text: blocks in, Markdown out.
 *
 * Whatever is on the page must be read back the same, by this library and by
 * any other Markdown reader (the phone apps read the same value). So a
 * character that would read as a mark is escaped, and only there — a price
 * with an asterisk stays a price — and every paragraph is read back before
 * it leaves, trying the next way of writing its marks when it reads apart.
 */

/** One character and how it looks; a line is a list of them. */
type Glyph = {
  bold: boolean
  character: string
  href: string | undefined
  italic: boolean
}

const MARKS = ['bold', 'href', 'italic'] as const

type Mark = (typeof MARKS)[number]

type Dialect = {
  italic: '*' | '_'
  shield: boolean // a letter glued to a mark is written as its code
}

/** A title is one line already marked: nothing in it can start a block. */
type LineKind = 'heading' | 'paragraph'

const DIALECTS: Dialect[] = [
  { italic: '*', shield: false },
  { italic: '_', shield: false },
  { italic: '_', shield: true },
]

const WORD = /[\p{L}\p{N}]/u

const LINE_BREAK: Glyph = {
  bold: false,
  character: '\n',
  href: undefined,
  italic: false,
}

function glyphsOf(spans: RichTextSpan[]): Glyph[] {
  return spans.flatMap((span): Glyph[] =>
    span.type === 'break'
      ? [LINE_BREAK]
      : // By code point: half an emoji is not a character.
        Array.from(
          span.text.replace(/[\r\n\p{Zl}\p{Zp}]/gu, ' '),
          (character) => ({
            bold: span.bold,
            character,
            href: span.href,
            italic: span.italic,
          }),
        ),
  )
}

function isSpace(glyph: Glyph | undefined): boolean {
  return glyph === undefined || glyph.character.trim() === ''
}

function trimGlyphs(line: Glyph[]): Glyph[] {
  let start = 0
  let end = line.length

  while (start < end && isSpace(line[start])) {
    start++
  }
  while (end > start && isSpace(line[end - 1])) {
    end--
  }

  return line.slice(start, end)
}

/** The lines between the breaks, without the spaces around each one. */
function linesOf(spans: RichTextSpan[]): Glyph[][] {
  const lines: Glyph[][] = [[]]

  for (const glyph of glyphsOf(spans)) {
    if (glyph.character === '\n') {
      lines.push([])
    } else {
      lines[lines.length - 1]?.push(glyph)
    }
  }

  return lines.map(trimGlyphs)
}

/** `**bold **` marks nothing: a mark starts and ends on a character. */
function tighten(glyphs: Glyph[], mark: Mark): Glyph[] {
  const tight = glyphs.map((glyph) => ({ ...glyph }))
  const none = mark === 'href' ? undefined : false

  for (const order of [tight, [...tight].reverse()]) {
    let previous: Glyph | undefined

    for (const glyph of order) {
      // The space takes the mark only from the side the mark comes from.
      if (isSpace(glyph) && previous?.[mark] !== glyph[mark]) {
        Object.assign(glyph, { [mark]: none })
      }
      previous = glyph
    }
  }

  return tight
}

/** Whether two texts read the same; how a space looks is nobody's business. */
function readsAs(written: string, glyphs: Glyph[], kind: LineKind): boolean {
  const [block, ...others] = readRichText(
    kind === 'heading' ? `# ${written}` : written,
  )

  if (others.length > 0 || block?.type !== kind) {
    return false
  }

  const read = glyphsOf(block.content)

  return (
    read.length === glyphs.length &&
    read.every((glyph, index) => {
      const wanted = glyphs[index]

      return (
        wanted !== undefined &&
        glyph.character === wanted.character &&
        (isSpace(glyph) ||
          (glyph.bold === wanted.bold &&
            glyph.italic === wanted.italic &&
            glyph.href === wanted.href))
      )
    })
  )
}

/**
 * The places of a line whose character would start a block. Only a line that
 * begins with plain text can be taken for one.
 */
function blockMarks(line: string): number[] {
  const number = /^(\d{1,9})[.)](?=\s|$)/.exec(line)

  if (number) {
    return [number[1]?.length ?? 0]
  }

  return /^(?:#{1,6}(?=\s|$)|>|[-+*](?=\s|$)|([-*_])(?:\s*\1){2,}\s*$|[-=]+$)/.test(
    line,
  )
    ? [0]
    : []
}

function escapeGlyph(
  glyphs: Glyph[],
  index: number,
  taken: ReadonlySet<number>,
): string {
  const glyph = glyphs[index]
  const character = glyph?.character ?? ''
  const before = glyphs[index - 1]
  const after = glyphs[index + 1]
  const next = after?.character ?? ''
  const following = `${next}${glyphs[index + 2]?.character ?? ''}`
  // A mark written on either side stands where the text's neighbour did.
  const edge = [before, after].some((neighbour) =>
    MARKS.some(
      (mark) =>
        (neighbour?.[mark] || undefined) !== (glyph?.[mark] || undefined),
    ),
  )
  let escaped = taken.has(index)

  switch (character) {
    case '\\':
    case '`':
      escaped = true
      break
    case '*':
    case '_': {
      let start = index
      let end = index

      while (glyphs[start - 1]?.character === character) {
        start--
      }
      while (glyphs[end + 1]?.character === character) {
        end++
      }

      const left = glyphs[start - 1]
      const right = glyphs[end + 1]
      const loose = isSpace(left) && isSpace(right)
      const inWord =
        character === '_' &&
        WORD.test(left?.character ?? '') &&
        WORD.test(right?.character ?? '')

      escaped ||= edge || !(loose || inWord)
      break
    }
    case '<':
      escaped ||= /^[a-z/!?]/i.test(next)
      break
    case '&':
      escaped ||= /^(?:#\d|#x|[a-z])/i.test(following)
      break
    case '~':
      escaped ||= next === '~' || before?.character === '~'
      break
    case '[':
      escaped ||= glyph?.href !== undefined
      break
    case ']':
      escaped ||=
        glyph?.href !== undefined || edge || next === '(' || next === ':'
      break
    case '!':
      escaped ||= after?.href !== undefined && glyph?.href === undefined
      break
    case ':':
      escaped ||=
        glyph?.href === undefined &&
        following === '//' &&
        /https?$/i.test(
          glyphs
            .slice(Math.max(0, index - 5), index)
            .map((one) => one.character)
            .join(''),
        )
      break
  }

  return escaped ? `\\${character}` : character
}

function writeAddress(href: string): string {
  return href.replaceAll('\\', '%5C').replace(/[()]/g, (one) => `\\${one}`)
}

/** Where each mark that starts here stops, so the longest opens first. */
function reach(glyphs: Glyph[], index: number, mark: Mark): number {
  let end = index

  while (end < glyphs.length && glyphs[end]?.[mark] === glyphs[index]?.[mark]) {
    end++
  }

  return end
}

/** The characters a reader would take for a block's mark. */
function takenForMarks(glyphs: Glyph[], kind: LineKind): Set<number> {
  const taken = new Set<number>()
  const last = glyphs.length - 1

  if (kind === 'heading') {
    // "Title #" would lose its "#", as the mark that closes a title.
    return glyphs[last]?.character === '#' ? taken.add(last) : taken
  }

  let start = 0

  while (start < glyphs.length) {
    let end = start

    while (end < glyphs.length && glyphs[end]?.character !== '\n') {
      end++
    }

    const first = glyphs[start]

    if (first && !(first.bold || first.italic || first.href)) {
      const line = glyphs.slice(start, end)

      for (const place of blockMarks(line.map((g) => g.character).join(''))) {
        taken.add(start + place)
      }
    }

    start = end + 1
  }

  return taken
}

function writeGlyphs(
  glyphs: Glyph[],
  dialect: Dialect,
  kind: LineKind,
): string {
  const taken = takenForMarks(glyphs, kind)

  const open: { address?: string; mark: Mark }[] = []
  let written = ''
  let shielded = false // the next letter goes as its code

  function delimiter(mark: Mark) {
    return mark === 'bold' ? '**' : dialect.italic
  }

  function shieldLast() {
    const last = [...written].at(-1) ?? ''

    if (dialect.shield && WORD.test(last)) {
      written = `${written.slice(0, -last.length)}&#${last.codePointAt(0)};`
    }
  }

  function close() {
    const closing = open.pop()

    if (closing?.mark === 'href') {
      written += `](${writeAddress(closing.address ?? '')})`
    } else if (closing) {
      written += delimiter(closing.mark)
      shielded = dialect.shield
    }
  }

  for (let index = 0; index < glyphs.length; index++) {
    const glyph = glyphs[index] as Glyph
    const stale = open.findIndex(({ address, mark }) =>
      mark === 'href' ? address !== glyph.href : !glyph[mark],
    )

    while (stale !== -1 && open.length > stale) {
      close()
    }

    // An address that is its own text is written bare, as a person would.
    if (glyph.href !== undefined && !open.some(({ mark }) => mark === 'href')) {
      const end = reach(glyphs, index, 'href')
      const label = glyphs.slice(index, end)
      const plain = label.every(
        (one) =>
          one.bold === glyph.bold &&
          one.italic === glyph.italic &&
          one.character !== '\n',
      )
      const itself =
        plain &&
        label.map((one) => one.character).join('') === glyph.href &&
        !(glyph.bold || glyph.italic)

      if (itself) {
        const alone = isSpace(glyphs[index - 1]) && isSpace(glyphs[end])
        const bare = alone && /^https?:.*[\p{L}\p{N}/]$/iu.test(glyph.href)

        written += bare ? glyph.href : `<${glyph.href}>`
        shielded = false
        index = end - 1
        continue
      }
    }

    if (!isSpace(glyph)) {
      const opening = (['href', 'bold', 'italic'] as const)
        .filter(
          (mark) =>
            glyph[mark] && !open.some((already) => already.mark === mark),
        )
        .sort(
          (one, other) =>
            reach(glyphs, index, other) - reach(glyphs, index, one),
        )

      for (const mark of opening) {
        shielded = false
        if (mark === 'href') {
          open.push({ address: glyph.href, mark })
          written += '['
        } else {
          open.push({ mark })
          shieldLast()
          written += delimiter(mark)
        }
      }
    }

    const code = shielded && WORD.test(glyph.character)

    written += code
      ? `&#${glyph.character.codePointAt(0)};`
      : escapeGlyph(glyphs, index, taken)
    shielded = false
  }

  while (open.length > 0) {
    close()
  }

  return written
}

function writeSpans(glyphs: Glyph[], kind: LineKind): string {
  const tight = tighten(tighten(tighten(glyphs, 'href'), 'bold'), 'italic')
  let written = ''

  for (const dialect of DIALECTS) {
    written = writeGlyphs(tight, dialect, kind)

    if (readsAs(written, tight, kind)) {
      break
    }
  }

  return written
}

/**
 * The lines of a paragraph. An empty one in the middle separates two
 * paragraphs in Markdown, so what follows it is written as another.
 */
function writeParagraph(spans: RichTextSpan[]): string {
  const written: string[] = []
  let together: Glyph[] = []

  function close() {
    if (together.length > 0) {
      written.push(writeSpans(together, 'paragraph'))
      together = []
    }
  }

  for (const line of linesOf(spans)) {
    if (line.length === 0) {
      close()
      written.push('')
    } else {
      if (together.length > 0) {
        together.push(LINE_BREAK)
      }
      together.push(...line)
    }
  }

  close()

  return written.join('\n').trimEnd()
}

/** A title is one line in Markdown, so each line of one is written as its own. */
function writeHeading(spans: RichTextSpan[], level: number): string {
  const mark = '#'.repeat(level)
  const lines = linesOf(spans).filter((line) => line.length > 0)

  return lines.length === 0
    ? mark
    : lines.map((line) => `${mark} ${writeSpans(line, 'heading')}`).join('\n\n')
}

function writeList(
  block: Extract<RichTextBlock, { type: 'list' }>,
  other: boolean,
): string {
  return block.items
    .map((item, index) => {
      const mark = block.ordered
        ? `${block.start + index}${other ? ')' : '.'}`
        : other
          ? '*'
          : '-'
      const indent = ' '.repeat(mark.length + 1)

      return `${mark} ${writeBlocks(item, true)}`
        .replace(/\n(?!\n|$)/g, `\n${indent}`)
        .replace(/ +(?=\n|$)/g, '')
    })
    .join('\n')
}

function isEmpty(block: RichTextBlock): boolean {
  return (
    block.type === 'paragraph' &&
    linesOf(block.content).every((line) => line.length === 0)
  )
}

/** What each paragraph and title was written as; a block never changes. */
const alreadyWritten = new WeakMap<RichTextBlock, string>()

function writeBlock(block: RichTextBlock, other: boolean): string {
  switch (block.type) {
    case 'divider':
      return '---'
    case 'list':
      return writeList(block, other)
    case 'quote':
      return writeBlocks(block.content)
        .replace(/^(?=.)/gm, '> ')
        .replace(/^$/gm, '>')
    default: {
      const text =
        alreadyWritten.get(block) ??
        (block.type === 'heading'
          ? writeHeading(block.content, block.level)
          : writeParagraph(block.content))

      alreadyWritten.set(block, text)

      return text
    }
  }
}

function writeBlocks(blocks: RichTextBlock[], inItem = false): string {
  let written = ''
  let empty = 0
  let previous: RichTextBlock | undefined
  let other = false // the list before this one took the usual mark

  for (const block of blocks) {
    if (isEmpty(block)) {
      empty++
      continue
    }

    // Two lists in a row, one with each mark, or they would be read as one.
    other =
      block.type === 'list' &&
      previous?.type === 'list' &&
      previous.ordered === block.ordered &&
      !other

    const text = writeBlock(block, other)
    const glued =
      inItem &&
      empty === 0 &&
      previous?.type === 'paragraph' &&
      block.type === 'list' &&
      (!block.ordered || block.start === 1) &&
      /^\S+ \S/.test(text)

    written +=
      (previous === undefined ? '' : glued ? '\n' : '\n\n') +
      '\n'.repeat(empty) +
      text
    empty = 0
    previous = block
  }

  return written
}

/** The Markdown of a text's blocks; empty when nothing is written in it. */
export function writeRichText(blocks: RichTextBlock[]): string {
  return writeBlocks(blocks)
}

/**
 * The address a person typed, ready to link: `shop.com` becomes a web page,
 * `ana@shop.com` an email and `+1 555 0100` a phone number. Undefined when no
 * link may open it.
 */
export function addressOf(typed: string): string | undefined {
  const address = typed.trim()

  if (/^[^\s@:/]+@[^\s@:/]+\.[^\s@:/]+$/.test(address)) {
    return safeHref(`mailto:${address}`)
  }

  if (/^\+?[\d\s().-]{7,}$/.test(address)) {
    return safeHref(`tel:${address.replace(/[^+\d]/g, '')}`)
  }

  return (
    safeHref(address) ??
    (/^[\p{L}\p{N}][\p{L}\p{N}-]*(?:\.[\p{L}\p{N}-]+)+(?:[:/?#]\S*)?$/u.test(
      address,
    )
      ? safeHref(`https://${address}`)
      : undefined)
  )
}

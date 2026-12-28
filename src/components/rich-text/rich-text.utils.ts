/**
 * The reader's half of the rich text: Markdown in, blocks out. The editor
 * starts from the same blocks, so what a person writes and what another one
 * reads can never be two different readings of the same text.
 *
 * Only the subset the editor writes is recognised. Everything else — HTML, a
 * table, code, an image — is text, and stays on the page as it was typed.
 */

/** A stretch of a line that reads the same, or the break between two lines. */
export type RichTextSpan =
  | {
      bold: boolean
      href: string | undefined
      italic: boolean
      text: string
      type: 'text'
    }
  | {
      type: 'break'
    }

export type RichTextBlock =
  | {
      content: RichTextSpan[]
      type: 'paragraph'
    }
  | {
      content: RichTextSpan[]
      level: 1 | 2 | 3
      type: 'heading'
    }
  | {
      items: RichTextBlock[][]
      ordered: boolean
      start: number // the first item's number
      type: 'list'
    }
  | {
      content: RichTextBlock[]
      type: 'quote'
    }
  | {
      type: 'divider'
    }

/** Past this nesting a marker is plain text: a hostile text cannot recurse without end. */
const MAX_DEPTH = 12

/** The longest address a link takes; it also bounds the search for one. */
const MAX_ADDRESS = 2048

const HEADING = /^ {0,3}(#{1,6})(?=[ \t]|$)/

const DIVIDER = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/

const QUOTE = /^ {0,3}> ?/

const MARKER = /^( {0,3})(?:([-*+])|(\d{1,9})([.)]))(?=[ \t]|$)/

const PUNCTUATION = /[\p{P}\p{S}]/u

const ESCAPABLE = /[!-/:-@[-`{-~]/

/**
 * The address a link may open, or undefined. The text comes from a stranger:
 * only a web page, an email or a phone number, never `javascript:` or
 * `data:`, however they are written.
 */
export function safeHref(address: string | null | undefined) {
  const href = address?.trim() ?? ''

  return href.length <= MAX_ADDRESS &&
    /^(?:https?:\/\/[^\s/]|mailto:[^\s]|tel:[+\d(])[^\s\p{Cc}<>"]*$/iu.test(
      href,
    )
    ? href
    : undefined
}

function isBlank(line: string | undefined): boolean {
  return line === undefined || line.trim() === ''
}

function indentOf(line: string): number {
  return line.length - line.trimStart().length
}

type Marker = {
  delimiter: string
  end: number // where the marker stops
  number: number // 0 for a bullet
  ordered: boolean
}

function markerOf(line: string | undefined): Marker | undefined {
  if (line === undefined || DIVIDER.test(line)) {
    return undefined
  }

  const match = MARKER.exec(line)

  return match
    ? {
        delimiter: match[2] ?? match[4] ?? '',
        end: match[0].length,
        number: Number(match[3] ?? 0),
        ordered: match[3] !== undefined,
      }
    : undefined
}

/** A heading or a divider: a line of its own, that no other line continues. */
function standsAlone(line: string): boolean {
  return HEADING.test(line) || DIVIDER.test(line)
}

/** Whether a line under a paragraph ends it, with no blank line between them. */
function interrupts(line: string): boolean {
  const marker = markerOf(line)

  if (marker) {
    // "…do ano de\n2024. Texto" is a sentence, not a list.
    return (
      !isBlank(line.slice(marker.end)) &&
      (!marker.ordered || marker.number === 1)
    )
  }

  return standsAlone(line) || QUOTE.test(line)
}

/** Whether a list goes on at this marker: the same mark, and the next number. */
function continues(
  list: Marker,
  last: number,
  marker: Marker | undefined,
): marker is Marker {
  return (
    marker?.delimiter === list.delimiter &&
    // A number out of sequence starts another list, so every item keeps the
    // number it was written with ("1. 1. 1." is one list by convention).
    (!list.ordered || marker.number === last || marker.number === last + 1)
  )
}

type Reading<T> = {
  next: number // the first line not read
  read: T
}

function readItem(
  lines: string[],
  start: number,
  marker: Marker,
): Reading<string[]> {
  const line = lines[start] ?? ''
  const rest = line.slice(marker.end)
  const space = isBlank(rest) ? 1 : indentOf(rest)
  const offset = marker.end + (space > 4 ? 1 : space)
  const read = [line.slice(offset)]
  let index = start + 1

  while (index < lines.length) {
    let filled = index

    while (filled < lines.length && isBlank(lines[filled])) {
      filled++
    }

    const next = lines[filled]

    if (next === undefined) {
      break
    }

    if (indentOf(next) >= offset) {
      for (; index < filled; index++) {
        read.push('')
      }
      read.push(next.slice(offset))
      index++
      continue
    }

    const last = read[read.length - 1] ?? ''
    // A line glued to the item's text belongs to it, indented or not.
    const glued =
      filled === index &&
      !isBlank(last) &&
      !standsAlone(last) &&
      !markerOf(next) &&
      !interrupts(next)

    if (!glued) {
      break
    }

    read.push(next.trimStart())
    index++
  }

  return { next: index, read }
}

function readList(
  lines: string[],
  start: number,
  list: Marker,
  depth: number,
): Reading<RichTextBlock> {
  const items: RichTextBlock[][] = []
  let marker: Marker | undefined = list
  let last = list.number
  let index = start

  while (marker) {
    const item = readItem(lines, index, marker)

    items.push(readBlocks(item.read, depth + 1))
    last = marker.number
    index = item.next

    let following = index

    while (following < lines.length && isBlank(lines[following])) {
      following++
    }

    marker = markerOf(lines[following])

    if (!continues(list, last, marker)) {
      break
    }

    index = following
  }

  return {
    next: index,
    read: { items, ordered: list.ordered, start: list.number, type: 'list' },
  }
}

function readQuote(
  lines: string[],
  start: number,
  depth: number,
): Reading<RichTextBlock> {
  const inner: string[] = []
  let index = start

  while (index < lines.length) {
    const line = lines[index] ?? ''

    if (QUOTE.test(line)) {
      inner.push(line.replace(QUOTE, ''))
      index++
      continue
    }

    const last = inner[inner.length - 1] ?? ''

    if (
      isBlank(line) ||
      isBlank(last) ||
      standsAlone(last) ||
      interrupts(line)
    ) {
      break
    }

    inner.push(line.trimStart())
    index++
  }

  return {
    next: index,
    read: { content: readBlocks(inner, depth + 1), type: 'quote' },
  }
}

function readHeading(line: string, marks: string): RichTextBlock {
  const text = line.trim().slice(marks.length).trim()
  // "## Title ##" is the same title: the closing marks are not part of it.
  const closing = /(?:^|[ \t])#+$/.exec(text)

  return {
    content: readSpans(closing ? text.slice(0, closing.index).trim() : text),
    level: Math.min(marks.length, 3) as 1 | 2 | 3,
    type: 'heading',
  }
}

function readBlocks(lines: string[], depth: number): RichTextBlock[] {
  const blocks: RichTextBlock[] = []
  let paragraph: string[] = []
  let blank = 0
  let index = 0

  function closeParagraph() {
    if (paragraph.length > 0) {
      blocks.push({
        content: readSpans(paragraph.join('\n')),
        type: 'paragraph',
      })
      paragraph = []
    }
  }

  // One blank line separates two blocks; each one more is a line the writer
  // left empty, and it stays on the page.
  function openBlock() {
    closeParagraph()

    for (let line = blocks.length > 0 ? 1 : 0; line < blank; line++) {
      blocks.push({ content: [], type: 'paragraph' })
    }

    blank = 0
  }

  while (index < lines.length) {
    const line = lines[index] ?? ''

    if (isBlank(line)) {
      closeParagraph()
      blank++
      index++
      continue
    }

    if (paragraph.length > 0 && !interrupts(line)) {
      paragraph.push(line.trim())
      index++
      continue
    }

    openBlock()

    const heading = HEADING.exec(line)
    const marker = markerOf(line)
    const nests = depth < MAX_DEPTH

    if (heading) {
      blocks.push(readHeading(line, heading[1] ?? ''))
      index++
    } else if (DIVIDER.test(line)) {
      blocks.push({ type: 'divider' })
      index++
    } else if (nests && marker) {
      const list = readList(lines, index, marker, depth)
      blocks.push(list.read)
      index = list.next
    } else if (nests && QUOTE.test(line)) {
      const quote = readQuote(lines, index, depth)
      blocks.push(quote.read)
      index = quote.next
    } else {
      paragraph.push(line.trim())
      index++
    }
  }

  closeParagraph()

  return blocks
}

/** The blocks a Markdown text holds. */
export function readRichText(value: string | null | undefined) {
  if (isBlank(value ?? '')) {
    return []
  }

  const lines = (value ?? '')
    .replace(/\r\n?|\p{Zl}|\p{Zp}/gu, '\n')
    .split('\n')
    .map((line) =>
      line.replace(/^[ \t]+/, (indent) => indent.replaceAll('\t', '    ')),
    )

  return readBlocks(lines, 0)
}

// ---------------------------------------------------------------------------
// Inside a line
// ---------------------------------------------------------------------------

type Run = {
  canClose: boolean
  canOpen: boolean
  character: string
  left: number // marks not used yet
  length: number
  next: Run | undefined
  piece: number // its place among the pieces
  previous: Run | undefined
}

type Piece = {
  bold: boolean // set on a link's own text, already read
  href?: string
  italic: boolean
  run?: Run
  text: string // '\n' alone is a line break
}

function characterBefore(source: string, at: number): string {
  if (at === 0) {
    return ''
  }

  const unit = source.charCodeAt(at - 1)
  const low = unit >= 0xdc00 && unit <= 0xdfff

  return source.slice(low ? at - 2 : at - 1, at)
}

function characterAt(source: string, at: number): string {
  const point = source.codePointAt(at)

  return point === undefined ? '' : String.fromCodePoint(point)
}

/** Whether a run of `*` or `_` can open or close, by what stands beside it. */
function readRun(source: string, at: number, piece: number): Run {
  const character = source[at] ?? ''
  let end = at

  while (source[end] === character) {
    end++
  }

  const before = characterBefore(source, at)
  const after = characterAt(source, end)
  const spaceBefore = before.trim() === ''
  const spaceAfter = after.trim() === ''
  const markBefore = PUNCTUATION.test(before)
  const markAfter = PUNCTUATION.test(after)
  const opens = !spaceAfter && (!markAfter || spaceBefore || markBefore)
  const closes = !spaceBefore && (!markBefore || spaceAfter || markAfter)
  // An underscore inside a word is part of it: nome_do_arquivo.
  const word = character === '_'

  return {
    canClose: closes && (!word || !opens || markAfter),
    canOpen: opens && (!word || !closes || markBefore),
    character,
    left: end - at,
    length: end - at,
    next: undefined,
    piece,
    previous: undefined,
  }
}

/** Where the bracket opened at each place closes. */
function matchBrackets(source: string): Map<number, number> {
  const closing = new Map<number, number>()
  const open: number[] = []

  for (let at = 0; at < source.length; at++) {
    const character = source[at]

    if (character === '\\') {
      at++
    } else if (character === '[') {
      open.push(at)
    } else if (character === ']') {
      const start = open.pop()

      if (start !== undefined) {
        closing.set(start, at)
      }
    }
  }

  return closing
}

type Address = {
  end: number
  href: string
}

/** The `(address)` that follows a link's text, when a link may open it. */
function readAddress(source: string, at: number): Address | undefined {
  // Looked at before the search for its end: most brackets are not a link.
  if (!/^\(\s*<?(?:https?|mailto|tel):/i.test(source.slice(at, at + 32))) {
    return undefined
  }

  const limit = Math.min(source.length, at + MAX_ADDRESS)
  let address = ''
  let depth = 0
  let end = at + 1

  while (/\s/.test(source[end] ?? '')) {
    end++
  }

  for (; end < limit; end++) {
    const character = source[end] ?? ''

    if (character === '\\' && ESCAPABLE.test(source[end + 1] ?? '')) {
      end++
      address += source[end]
      continue
    }

    if (/\s/.test(character) || (character === ')' && depth === 0)) {
      break
    }

    depth += character === '(' ? 1 : character === ')' ? -1 : 0
    address += character
  }

  const title = /^\s+(?:"[^"\n]*"|'[^'\n]*')\s*(?=\))/.exec(
    source.slice(end, end + MAX_ADDRESS),
  )

  end += title?.[0].length ?? 0

  const href = safeHref(address.replace(/^<(.*)>$/, '$1'))

  return href !== undefined && source[end] === ')'
    ? { end: end + 1, href }
    : undefined
}

/** An address written out in the text: `https://…`, or `<https://…>`. */
function readBareAddress(source: string, at: number): Address | undefined {
  const window = source.slice(at, at + MAX_ADDRESS)
  const wrapped = /^<((?:https?:\/\/|mailto:|tel:)[^\s<>]+)>/i.exec(window)

  if (wrapped) {
    const href = safeHref(wrapped[1])

    return href === undefined
      ? undefined
      : { end: at + wrapped[0].length, href }
  }

  if (/[\p{L}\p{N}]/u.test(characterBefore(source, at))) {
    return undefined
  }

  let address = /^https?:\/\/[^\s<>\\]+/i.exec(window)?.[0] ?? ''
  let trimmed = ''

  // The sentence's punctuation is not part of the address.
  while (address !== trimmed) {
    trimmed = address
    address = address.replace(/["'*,.:;?!_~\]]$/, '')

    if (
      address.endsWith(')') &&
      address.split(')').length > address.split('(').length
    ) {
      address = address.slice(0, -1)
    }
  }

  const href = safeHref(address)

  return href === undefined ? undefined : { end: at + address.length, href }
}

/** Pairs the runs as CommonMark does, and says which pieces each pair covers. */
function pairRuns(first: Run | undefined, count: number) {
  const bold = new Int32Array(count + 1)
  const italic = new Int32Array(count + 1)
  // Where the search for an opener stops, per kind of closer: without it a
  // text made of marks costs the square of its length.
  const floors = new Map<string, number>()

  function drop(run: Run) {
    if (run.previous) {
      run.previous.next = run.next
    }
    if (run.next) {
      run.next.previous = run.previous
    }
  }

  let closer = first

  while (closer) {
    if (!closer.canClose) {
      closer = closer.next
      continue
    }

    const kind = `${closer.character}${closer.canOpen}${closer.length % 3}`
    const floor = floors.get(kind) ?? -1
    let opener = closer.previous

    while (opener && opener.piece > floor) {
      const both = closer.canOpen || opener.canClose
      const clash =
        both &&
        closer.length % 3 !== 0 &&
        (closer.length + opener.length) % 3 === 0

      if (opener.character === closer.character && opener.canOpen && !clash) {
        break
      }

      opener = opener.previous
    }

    if (!opener || opener.piece <= floor) {
      floors.set(kind, closer.previous?.piece ?? -1)
      const next: Run | undefined = closer.next

      if (!closer.canOpen) {
        drop(closer)
      }

      closer = next
      continue
    }

    const used = opener.left > 1 && closer.left > 1 ? 2 : 1
    const depth = used === 2 ? bold : italic

    depth[opener.piece + 1] = (depth[opener.piece + 1] ?? 0) + 1
    depth[closer.piece] = (depth[closer.piece] ?? 0) - 1
    opener.left -= used
    closer.left -= used
    opener.next = closer
    closer.previous = opener

    if (opener.left === 0) {
      drop(opener)
    }

    if (closer.left === 0) {
      const next: Run | undefined = closer.next
      drop(closer)
      closer = next
    }
  }

  return { bold, italic }
}

function sameMarks(one: RichTextSpan, other: RichTextSpan): boolean {
  return (
    one.type === 'text' &&
    other.type === 'text' &&
    one.bold === other.bold &&
    one.italic === other.italic &&
    one.href === other.href
  )
}

/** Adds a span to a line, joining the one before it when they read the same. */
function join(spans: RichTextSpan[], span: RichTextSpan) {
  const last = spans[spans.length - 1]

  if (last?.type === 'text' && span.type === 'text' && sameMarks(last, span)) {
    last.text += span.text
  } else {
    spans.push(span)
  }
}

function readSpans(source: string, linked = false): RichTextSpan[] {
  const pieces: Piece[] = []
  const brackets = linked ? undefined : matchBrackets(source)
  let first: Run | undefined
  let last: Run | undefined
  let text = ''

  function add(piece: Omit<Piece, 'bold' | 'italic'> & Partial<Piece>) {
    if (text !== '') {
      pieces.push({ bold: false, italic: false, text })
      text = ''
    }

    if (piece.text !== '') {
      pieces.push({ bold: false, italic: false, ...piece })
    }
  }

  function addLink(label: RichTextSpan[], href: string) {
    for (const span of label) {
      add(
        span.type === 'break'
          ? { href, text: '\n' }
          : { bold: span.bold, href, italic: span.italic, text: span.text },
      )
    }
  }

  let at = 0

  while (at < source.length) {
    const character = source[at] ?? ''
    const next = source[at + 1] ?? ''

    if (character === '\\' && (next === '\n' || ESCAPABLE.test(next))) {
      // Before a line break the slash is the break itself, written out.
      text += next === '\n' ? '' : next
      at += next === '\n' ? 1 : 2
      continue
    }

    if (character === '\n') {
      add({ text: '\n' })
      at++
      continue
    }

    if (character === '*' || character === '_') {
      add({ text: '' })
      const run = readRun(source, at, pieces.length)

      run.previous = last
      if (last) {
        last.next = run
      }
      last = run
      first ??= run
      pieces.push({ bold: false, italic: false, run, text: '' })
      at += run.length
      continue
    }

    if (character === '&') {
      const entity = /^&#(\d{2,7});/.exec(source.slice(at, at + 10))
      const point = Number(entity?.[1] ?? 0)

      if (entity && point >= 32 && point <= 0x10ffff) {
        text += String.fromCodePoint(point)
        at += entity[0].length
        continue
      }
    }

    if (brackets && character === '[') {
      const end = brackets.get(at)
      const address =
        end === undefined ? undefined : readAddress(source, end + 1)

      if (end !== undefined && end > at + 1 && address) {
        addLink(readSpans(source.slice(at + 1, end), true), address.href)
        at = address.end
        continue
      }
    }

    if (brackets && /[<h]/i.test(character)) {
      const address = readBareAddress(source, at)

      if (address) {
        add({ href: address.href, text: address.href })
        at = address.end
        continue
      }
    }

    text += character
    at++
  }

  add({ text: '' })

  const marks = pairRuns(first, pieces.length)
  const spans: RichTextSpan[] = []
  let bold = 0
  let italic = 0

  pieces.forEach((piece, index) => {
    bold += marks.bold[index] ?? 0
    italic += marks.italic[index] ?? 0

    // The marks no pair used are characters like any other.
    const own = piece.run
      ? piece.run.character.repeat(piece.run.left)
      : piece.text

    if (own === '\n') {
      join(spans, { type: 'break' })
    } else if (own !== '') {
      join(spans, {
        bold: piece.bold || bold > 0,
        href: piece.href,
        italic: piece.italic || italic > 0,
        text: own,
        type: 'text',
      })
    }
  })

  return spans
}

// ---------------------------------------------------------------------------
// Without the formatting
// ---------------------------------------------------------------------------

function plainSpans(spans: RichTextSpan[]): string {
  return spans
    .map((span) => (span.type === 'break' ? '\n' : span.text))
    .join('')
}

function plainBlocks(blocks: RichTextBlock[]): string[] {
  return blocks.flatMap((block): string[] => {
    switch (block.type) {
      case 'divider':
        return []
      case 'list':
        return block.items.map((item, index) => {
          const mark = block.ordered ? `${block.start + index}.` : '•'

          return `${mark} ${plainBlocks(item).join('\n')}`
        })
      case 'quote':
        return plainBlocks(block.content)
      default:
        return [plainSpans(block.content)].filter((text) => text !== '')
    }
  })
}

/**
 * What a rich text says, without its formatting: the lines of a preview, a
 * search result or a notification, where a `**` would show as two asterisks.
 */
export function richTextToPlainText(value: string | null | undefined): string {
  return plainBlocks(readRichText(value)).join('\n')
}

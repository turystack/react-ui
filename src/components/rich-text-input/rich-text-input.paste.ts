/**
 * What comes from another program, reduced to what this editor writes.
 *
 * The engine keeps only the nodes it knows, so nothing pasted ever runs. What
 * it cannot know is what the markup meant: Word writes a list as paragraphs
 * with a painted number, and a table's cells would run into one another.
 */

const DISCARDED =
  'script, style, title, meta, link, template, noscript, iframe, object, svg, canvas, img, picture, video, audio, button, select, input, textarea'

/** The styles that carry a meaning the editor has; the rest is the other program's look. */
const MEANINGFUL_STYLES = ['font-weight', 'font-style'] as const

function rename(element: Element, tag: string) {
  const renamed = element.ownerDocument.createElement(tag)

  renamed.append(...element.childNodes)
  element.replaceWith(renamed)
}

type WordItem = {
  level: number
  ordered: boolean
  start: number
}

/** Reads the painted mark of a Word list paragraph, and takes it off. */
function takeWordMark(paragraph: Element): WordItem | undefined {
  const level = /mso-list:\s*l\d+\s+level(\d+)/i.exec(
    paragraph.getAttribute('style') ?? '',
  )

  if (!level) {
    return undefined
  }

  const mark = Array.from(paragraph.querySelectorAll('span')).find((span) =>
    /mso-list:\s*ignore/i.test(span.getAttribute('style') ?? ''),
  )
  const text = mark?.textContent?.trim() ?? ''

  mark?.remove()

  return {
    level: Number(level[1]),
    ordered: /^\(?(?:\d{1,3}|[a-z]{1,4})[.)]/i.test(text),
    start: Number(/\d+/.exec(text)?.[0] ?? 1),
  }
}

function listWordParagraphs(body: HTMLElement) {
  let open: Element[] = [] // the list of each level, outermost first

  for (const paragraph of body.querySelectorAll('p, h1, h2, h3, h4, h5, h6')) {
    const item = takeWordMark(paragraph)

    if (!item) {
      continue
    }

    if (open[0] !== paragraph.previousElementSibling) {
      open = []
    }

    const tag = item.ordered ? 'ol' : 'ul'
    const level = Math.min(item.level, open.length + 1)

    open.length = level

    let list = open[level - 1]

    if (list?.localName !== tag) {
      list = body.ownerDocument.createElement(tag)

      if (item.ordered && item.start !== 1) {
        list.setAttribute('start', String(item.start))
      }

      const parent = open[level - 2]?.lastElementChild

      if (parent) {
        parent.append(list)
      } else {
        paragraph.before(list)
      }

      open[level - 1] = list
    }

    const entry = body.ownerDocument.createElement('li')
    const text = body.ownerDocument.createElement('p')

    text.append(...paragraph.childNodes)
    entry.append(text)
    list.append(entry)
    paragraph.remove()
  }
}

function stripAttributes(element: Element) {
  const style = MEANINGFUL_STYLES.flatMap((property) => {
    const value =
      element instanceof HTMLElement
        ? element.style.getPropertyValue(property)
        : ''

    return value === '' ? [] : [`${property}: ${value}`]
  })

  for (const { name } of Array.from(element.attributes)) {
    const kept =
      // The engine's own note of how much of its text was copied.
      name === 'data-pm-slice' ||
      (name === 'href' && element.localName === 'a') ||
      (name === 'start' && element.localName === 'ol')

    if (!kept) {
      element.removeAttribute(name)
    }
  }

  if (style.length > 0) {
    element.setAttribute('style', style.join('; '))
  }
}

/** The HTML of a paste, with its meaning kept and everything else left out. */
export function cleanPastedHtml(html: string): string {
  // A parsed document is inert: no script runs and no image loads in it.
  const { body } = new DOMParser().parseFromString(html, 'text/html')

  for (const element of body.querySelectorAll(DISCARDED)) {
    element.remove()
  }

  listWordParagraphs(body)

  for (const cell of body.querySelectorAll('caption, td, th')) {
    rename(cell, 'div')
  }

  for (const element of body.querySelectorAll('*')) {
    stripAttributes(element)
  }

  return body.innerHTML
}

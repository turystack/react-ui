import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { splitWords } from './text-reveal.utils'

const split = (text: React.ReactNode) =>
  renderToStaticMarkup(splitWords(text, (word, key) => <i key={key}>{word}</i>))

describe('splitWords', () => {
  it('draws each word and leaves the spaces between them as they are', () => {
    expect(split('Bring  the beach ')).toBe(
      '<i>Bring</i>  <i>the</i> <i>beach</i> ',
    )
  })

  it('goes into the markup, at any depth, and keeps a line break', () => {
    expect(
      split([
        'One',
        <br key="break" />,
        <b key="bold">
          two <em>three</em>
        </b>,
      ]),
    ).toBe('<i>One</i><br/><b><i>two</i> <em><i>three</i></em></b>')
  })

  it('draws an element with no text of its own as one word', () => {
    expect(split(<img alt="" />)).toBe('<i><img alt=""/></i>')
  })

  it('has nothing to draw for nothing', () => {
    expect(split([null, false, undefined, ''])).toBe('')
  })
})

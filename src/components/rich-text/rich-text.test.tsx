import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { RichText } from './rich-text'

describe('RichText', () => {
  it('shows titles, lists, quotes and dividers as what they are', () => {
    render(
      <RichText
        value={
          '# Exchanges\n\nUp to **30 days** *always*.\n\n3. Call\n4. Send\n\n- Boxed\n\n> Thanks\n\n---'
        }
      />,
    )

    expect(
      screen.getByRole('heading', { level: 2, name: 'Exchanges' }),
    ).toBeInTheDocument()
    expect(screen.getByText('30 days').tagName).toBe('STRONG')
    expect(screen.getByText('always').tagName).toBe('EM')
    const [numbered, bulleted] = screen.getAllByRole('list')
    expect(numbered).toHaveAttribute('start', '3')
    expect(
      within(numbered as HTMLElement).getAllByRole('listitem'),
    ).toHaveLength(2)
    expect(bulleted).toHaveTextContent('Boxed')
    expect(screen.getByRole('blockquote')).toHaveTextContent('Thanks')
    expect(screen.getByRole('separator')).toBeInTheDocument()
  })

  it('fits the titles in the outline of the page', () => {
    render(<RichText headingLevel={5} value={'# A\n\n## B\n\n### C'} />)

    expect(screen.getByRole('heading', { name: 'A' }).tagName).toBe('H5')
    expect(screen.getByRole('heading', { name: 'B' }).tagName).toBe('H6')
    // There is no h7: the outline stops, the look does not.
    expect(screen.getByRole('heading', { name: 'C' }).tagName).toBe('H6')
    expect(screen.getByRole('heading', { name: 'C' })).toHaveAttribute(
      'data-level',
      '3',
    )
  })

  it('opens a page in a new tab, cut off from this one, and an email in place', () => {
    render(
      <RichText value="[site](https://shop.com) [write](mailto:ana@shop.com)" />,
    )

    const site = screen.getByRole('link', { name: 'site' })
    expect(site).toHaveAttribute('href', 'https://shop.com')
    expect(site).toHaveAttribute('target', '_blank')
    expect(site).toHaveAttribute('rel', 'noopener noreferrer nofollow')
    expect(screen.getByRole('link', { name: 'write' })).not.toHaveAttribute(
      'target',
    )
  })

  it('shows HTML and unsafe links as the text they are', () => {
    const { container } = render(
      <RichText
        value={
          '<img src=x onerror=alert(1)><script>alert(1)</script>\n[tap](javascript:alert(1))'
        }
      />,
    )

    expect(container.querySelector('img, script, a')).toBeNull()
    expect(container).toHaveTextContent(
      '<img src=x onerror=alert(1)><script>alert(1)</script>[tap](javascript:alert(1))',
    )
  })

  it('keeps the line breaks of a plain text', () => {
    const { container } = render(<RichText value={'One\nTwo'} />)

    expect(container.querySelectorAll('br')).toHaveLength(1)
  })

  it('says the language of the text and its size', () => {
    render(<RichText lang="fr" size="sm" value="Bonjour" />)

    expect(screen.getByTestId('rich-text')).toHaveAttribute('lang', 'fr')
    expect(screen.getByTestId('rich-text')).toHaveAttribute('data-size', 'sm')
  })

  it('renders nothing for an empty text', () => {
    const { container } = render(<RichText value={null} />)

    expect(container).toBeEmptyDOMElement()
  })
})

import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Separator } from './separator'

describe('Separator', () => {
  it('announces a horizontal divider when no orientation is asked for', () => {
    render(<Separator />)

    expect(screen.getByRole('separator')).toHaveAttribute(
      'aria-orientation',
      'horizontal',
    )
  })

  it('announces the vertical orientation when asked for it', () => {
    render(<Separator orientation="vertical" />)

    expect(screen.getByRole('separator')).toHaveAttribute(
      'aria-orientation',
      'vertical',
    )
  })

  it('leaves the accessibility tree while staying on screen when decorative', () => {
    render(<Separator decorative />)

    expect(screen.queryByRole('separator')).not.toBeInTheDocument()
    expect(screen.getByTestId('separator')).toHaveAttribute(
      'aria-hidden',
      'true',
    )
  })

  it('stays announced when decorative is explicitly turned off', () => {
    render(<Separator decorative={false} />)

    expect(screen.getByRole('separator')).toHaveAttribute(
      'aria-hidden',
      'false',
    )
  })

  it('reserves no room around the line by default', () => {
    render(<Separator />)

    expect(screen.getByTestId('separator').className).not.toMatch(/\bmy-/)
  })
})

describe.each(['sm', 'md', 'lg'] as const)(
  'Separator spacing %s',
  (spacing) => {
    it('reserves room above and below a horizontal divider', () => {
      render(<Separator spacing={spacing} />)

      expect(screen.getByTestId('separator').className).toMatch(/\bmy-/)
    })

    it('reserves room either side of a vertical divider', () => {
      render(<Separator orientation="vertical" spacing={spacing} />)

      expect(screen.getByTestId('separator').className).toMatch(/\bmx-/)
    })
  },
)

describe('Separator line and label', () => {
  it('announces one separator named by its word, its two halves drawn only', () => {
    render(<Separator label="or" />)

    const separator = screen.getByRole('separator', {
      name: 'or',
    })

    expect(separator).toHaveTextContent('or')
    expect(screen.getAllByRole('separator')).toHaveLength(1)
  })

  it('draws its line dotted when asked for it', () => {
    render(<Separator line="dotted" />)

    expect(screen.getByTestId('separator').className).toMatch(
      /\bborder-dotted\b/,
    )
  })

  it('draws a solid line by default', () => {
    render(<Separator />)

    expect(screen.getByTestId('separator').className).toMatch(
      /\bborder-solid\b/,
    )
  })

  it('keeps the word out of a vertical line', () => {
    render(<Separator label="or" orientation="vertical" />)

    expect(screen.getByRole('separator')).not.toHaveTextContent('or')
  })
})

import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { Typography } from '@/components/typography'

import { stubInView } from '../../../tests/support/in-view'
import { TextReveal } from './text-reveal'

let inView: ReturnType<typeof stubInView>

beforeEach(() => {
  inView = stubInView()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

const words = () => screen.getAllByTestId('text-reveal-word')

describe('TextReveal', () => {
  it('stays one text for a screen reader, a search engine and a copy', () => {
    render(
      <Typography component="h1">
        <TextReveal>
          Your business <Typography variant="primary">in one place</Typography>
        </TextReveal>
      </Typography>,
    )

    expect(
      screen.getByRole('heading', {
        name: 'Your business in one place',
      }),
    ).toHaveTextContent(/^Your business in one place$/)
  })

  it('moves each word, and keeps the markup around it', () => {
    render(
      <TextReveal>
        Your business <br />
        <strong>in one</strong> place
      </TextReveal>,
    )

    expect(words().map((word) => word.textContent)).toEqual([
      'Your',
      'business',
      'in',
      'one',
      'place',
    ])
    expect(screen.getByTestId('text-reveal-root').querySelector('br')).not.toBe(
      null,
    )
    expect(words()[2].closest('strong')).toHaveTextContent('in one')
  })

  it('moves what holds no text of its own as one word', () => {
    render(
      <TextReveal>
        From <input aria-label="price" /> {9}
      </TextReveal>,
    )

    expect(words()).toHaveLength(3)
    expect(words()[1]).toContainElement(screen.getByLabelText('price'))
    expect(words()[2]).toHaveTextContent('9')
  })

  it('leaves what is drawn by a function alone, as one word', () => {
    const Count = ({ children }: { children: (value: number) => string }) => (
      <b>{children(3)}</b>
    )

    render(
      <TextReveal>
        <Count>{(value) => `${value} seats`}</Count>
      </TextReveal>,
    )

    expect(words()).toHaveLength(1)
    expect(words()[0]).toHaveTextContent('3 seats')
  })

  it('plays the words in order once the text is in view', () => {
    render(
      <TextReveal delay="sm" stagger="md">
        Bring the beach
      </TextReveal>,
    )
    const root = screen.getByTestId('text-reveal-root')

    expect(root).toHaveAttribute('data-state', 'waiting')
    inView.show([root])
    expect(root).toHaveAttribute('data-state', 'shown')
    expect(words().map((word) => word.style.transitionDelay)).toEqual([
      '100ms',
      '190ms',
      '280ms',
    ])
  })

  it('keys every word it splits', () => {
    const report = vi.spyOn(console, 'error').mockImplementation(() => {})

    render(
      <TextReveal>
        {['Your business ', <b key="place">in one place</b>]}
      </TextReveal>,
    )

    expect(report).not.toHaveBeenCalled()
  })
})

import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { BrowserFrame } from './browser-frame'

describe('BrowserFrame', () => {
  it('is a region named by what it shows, holding the page', () => {
    render(
      <BrowserFrame ariaLabel="The orders panel">
        <img alt="Orders of the day" src="/orders.png" />
      </BrowserFrame>,
    )

    expect(
      within(
        screen.getByRole('region', { name: 'The orders panel' }),
      ).getByRole('img', { name: 'Orders of the day' }),
    ).toBeInTheDocument()
  })

  it('reads an address, and keeps it from assistive technology', () => {
    render(
      <BrowserFrame address="console.acme.com" ariaLabel="The orders panel" />,
    )

    expect(
      screen.getByText('console.acme.com').closest('[aria-hidden="true"]'),
    ).not.toBeNull()
  })

  it('is no region of its own without a name', () => {
    render(
      <BrowserFrame>
        <img alt="The orders" src="/orders.png" />
      </BrowserFrame>,
    )

    expect(screen.queryByRole('region')).toBeNull()
  })
})

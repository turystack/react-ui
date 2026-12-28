import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { Resizable } from './resizable'

function Split(properties: Parameters<typeof Resizable>[0] = {}) {
  return (
    <Resizable {...properties}>
      <Resizable.Panel defaultSize={30} minSize={20}>
        list
      </Resizable.Panel>
      <Resizable.Handle withGrip />
      <Resizable.Panel>detail</Resizable.Panel>
    </Resizable>
  )
}

describe('Resizable', () => {
  it('renders the panels and the handle between them', () => {
    const { container } = render(<Split />)

    expect(container.querySelectorAll('[data-panel]')).toHaveLength(2)
    expect(container.querySelector('[data-separator]')).toBeInTheDocument()
  })

  it('gives the handle a keyboard role, not just a drag target', () => {
    const { container } = render(<Split />)

    expect(container.querySelector('[data-separator]')).toHaveAttribute(
      'role',
      'separator',
    )
  })

  it('reads its sizes as percentages, never as pixels', () => {
    const { container } = render(<Split />)
    const first = container.querySelector('[data-panel]')

    expect(first?.getAttribute('style') ?? '').toContain('%')
  })

  it('lays out vertically when asked', () => {
    const { container } = render(<Split direction="vertical" />)

    expect(container.querySelector('[data-group]')).toHaveAttribute(
      'data-panel-group-direction',
      'vertical',
    )
  })

  it('starts from the layout the app stored', () => {
    const { container } = render(
      <Resizable
        defaultLayout={{
          list: 25,
        }}
      >
        <Resizable.Panel id="list">list</Resizable.Panel>
        <Resizable.Handle />
        <Resizable.Panel id="detail">detail</Resizable.Panel>
      </Resizable>,
    )

    expect(container.querySelector('[data-panel]')).toBeInTheDocument()
  })

  it('pins the panels when the handle is disabled', () => {
    const { container } = render(
      <Resizable>
        <Resizable.Panel>list</Resizable.Panel>
        <Resizable.Handle disabled />
        <Resizable.Panel>detail</Resizable.Panel>
      </Resizable>,
    )

    expect(container.querySelector('[data-separator]')).toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })
})

describe('Resizable layout', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('reports the share of each panel as the handle moves with the keys', async () => {
    // jsdom lays nothing out; the library measures the group before it moves.
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(1000)

    const onChange = vi.fn()

    render(
      <Resizable onChange={onChange}>
        <Resizable.Panel defaultSize={30} id="list">
          list
        </Resizable.Panel>
        <Resizable.Handle />
        <Resizable.Panel defaultSize={70} id="detail">
          detail
        </Resizable.Panel>
      </Resizable>,
    )
    screen.getByRole('separator').focus()
    await userEvent.keyboard('{ArrowRight}')

    const [{ detail, list }] = onChange.mock.lastCall as [
      Record<string, number>,
    ]

    expect(list).toBeGreaterThan(30)
    expect(list + detail).toBe(100)
  })
})

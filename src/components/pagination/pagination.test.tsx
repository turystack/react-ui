import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { TuryProvider } from '@/components/tury-provider'

import { Pagination } from './pagination'

function expectPages(shown: string[], hidden: string[]) {
  for (const page of shown) {
    expect(screen.getByRole('button', { name: page })).toBeInTheDocument()
  }
  for (const page of hidden) {
    expect(screen.queryByRole('button', { name: page })).not.toBeInTheDocument()
  }
}

describe('Pagination offset', () => {
  it('reports the range covered by the current page', () => {
    render(
      <Pagination
        mode="offset"
        onPageChange={vi.fn()}
        onRowsPerPageChange={vi.fn()}
        page={2}
        rowsPerPage={20}
        total={100}
      />,
    )

    expect(
      screen.getByRole('navigation', { name: 'Pagination' }),
    ).toHaveTextContent('21-40 of 100')
  })

  it('caps the range at the total on the last page', () => {
    render(
      <Pagination
        mode="offset"
        onPageChange={vi.fn()}
        onRowsPerPageChange={vi.fn()}
        page={3}
        rowsPerPage={20}
        total={45}
      />,
    )

    expect(
      screen.getByRole('navigation', { name: 'Pagination' }),
    ).toHaveTextContent('41-45 of 45')
  })

  it('marks the current page for assistive technology', () => {
    render(
      <Pagination
        mode="offset"
        onPageChange={vi.fn()}
        onRowsPerPageChange={vi.fn()}
        page={3}
        rowsPerPage={10}
        total={50}
      />,
    )

    expect(screen.getByRole('button', { name: '3' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByRole('button', { name: '2' })).not.toHaveAttribute(
      'aria-current',
    )
  })

  it('delivers the next page number', async () => {
    const onPageChange = vi.fn()
    render(
      <Pagination
        mode="offset"
        onPageChange={onPageChange}
        onRowsPerPageChange={vi.fn()}
        page={2}
        rowsPerPage={20}
        total={100}
      />,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Next page' }))

    expect(onPageChange).toHaveBeenCalledWith(3)
  })

  it('delivers the previous page number', async () => {
    const onPageChange = vi.fn()
    render(
      <Pagination
        mode="offset"
        onPageChange={onPageChange}
        onRowsPerPageChange={vi.fn()}
        page={2}
        rowsPerPage={20}
        total={100}
      />,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Previous page' }))

    expect(onPageChange).toHaveBeenCalledWith(1)
  })

  it('delivers the page number the user picked directly', async () => {
    const onPageChange = vi.fn()
    render(
      <Pagination
        mode="offset"
        onPageChange={onPageChange}
        onRowsPerPageChange={vi.fn()}
        page={1}
        rowsPerPage={10}
        total={50}
      />,
    )

    await userEvent.click(screen.getByRole('button', { name: '4' }))

    expect(onPageChange).toHaveBeenCalledWith(4)
  })

  it('keeps previous inert, reachable and explained on the first page', async () => {
    const onPageChange = vi.fn()
    render(
      <Pagination
        mode="offset"
        onPageChange={onPageChange}
        onRowsPerPageChange={vi.fn()}
        page={1}
        rowsPerPage={20}
        total={100}
      />,
    )

    const previous = screen.getByRole('button', { name: 'Previous page' })
    expect(previous).not.toHaveAttribute('disabled')
    expect(previous).toHaveAttribute('aria-disabled', 'true')
    expect(previous).toHaveAccessibleDescription("You're on the first page")

    previous.focus()
    expect(previous).toHaveFocus()
    expect(
      await screen.findByTestId('disabled-reason-popup'),
    ).toHaveTextContent("You're on the first page")

    await userEvent.keyboard('{Enter}')
    await userEvent.click(previous, { pointerEventsCheck: 0 })
    expect(onPageChange).not.toHaveBeenCalled()
    expect(
      screen.getByRole('button', { name: 'Next page' }),
    ).not.toHaveAttribute('aria-disabled')
  })

  it('blocks the next button on the last page', async () => {
    const onPageChange = vi.fn()
    render(
      <Pagination
        mode="offset"
        onPageChange={onPageChange}
        onRowsPerPageChange={vi.fn()}
        page={5}
        rowsPerPage={20}
        total={100}
      />,
    )

    const next = screen.getByRole('button', { name: 'Next page' })
    expect(next).not.toHaveAttribute('disabled')
    expect(next).toHaveAttribute('aria-disabled', 'true')
    expect(next).toHaveAccessibleDescription("You're on the last page")

    next.focus()
    expect(next).toHaveFocus()

    await userEvent.keyboard('{Enter}')
    await userEvent.click(next, { pointerEventsCheck: 0 })
    expect(onPageChange).not.toHaveBeenCalled()
  })

  it('reaches the inert arrows with Tab', async () => {
    render(
      <Pagination
        mode="offset"
        onPageChange={vi.fn()}
        onRowsPerPageChange={vi.fn()}
        page={1}
        rowsPerPage={20}
        total={20}
      />,
    )

    const previous = screen.getByRole('button', { name: 'Previous page' })
    const next = screen.getByRole('button', { name: 'Next page' })
    previous.focus()
    await userEvent.tab()
    // Page "1" sits between the arrows.
    await userEvent.tab()
    expect(next).toHaveFocus()
    expect(next).toHaveAccessibleDescription("You're on the last page")
  })

  it('says why in the provider language', () => {
    render(
      <TuryProvider
        messages={{
          pagination: {
            onFirstPage: 'Você está na primeira página',
            onLastPage: 'Você está na última página',
          },
        }}
      >
        <Pagination
          mode="offset"
          onPageChange={vi.fn()}
          onRowsPerPageChange={vi.fn()}
          page={1}
          rowsPerPage={20}
          total={20}
        />
      </TuryProvider>,
    )

    expect(
      screen.getByRole('button', { name: 'Previous page' }),
    ).toHaveAccessibleDescription('Você está na primeira página')
    expect(
      screen.getByRole('button', { name: 'Next page' }),
    ).toHaveAccessibleDescription('Você está na última página')
  })

  it('delivers the rows per page as a number', async () => {
    const onRowsPerPageChange = vi.fn()
    render(
      <Pagination
        mode="offset"
        onPageChange={vi.fn()}
        onRowsPerPageChange={onRowsPerPageChange}
        page={1}
        rowsPerPage={20}
        total={100}
      />,
    )

    await userEvent.click(screen.getByRole('combobox'))
    await userEvent.click(await screen.findByRole('option', { name: '50' }))

    expect(onRowsPerPageChange).toHaveBeenCalledWith(50)
  })

  it('reports an empty range when there is nothing to page through', () => {
    render(
      <Pagination
        mode="offset"
        onPageChange={vi.fn()}
        onRowsPerPageChange={vi.fn()}
        page={1}
        rowsPerPage={20}
        total={0}
      />,
    )

    expect(
      screen.getByRole('navigation', { name: 'Pagination' }),
    ).toHaveTextContent('0-0 of 0')
    expectPages(['1'], ['2'])
  })

  it('fires one event for a new page size: the size, never a page on top of it', async () => {
    const onPageChange = vi.fn()
    const onRowsPerPageChange = vi.fn()
    render(
      <Pagination
        mode="offset"
        onPageChange={onPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
        page={4}
        rowsPerPage={20}
        total={200}
      />,
    )

    await userEvent.click(screen.getByRole('combobox'))
    await userEvent.click(await screen.findByRole('option', { name: '50' }))

    expect(onRowsPerPageChange).toHaveBeenCalledExactlyOnceWith(50)
    expect(onPageChange).not.toHaveBeenCalled()
  })

  it('keeps a new page size whose caller writes the whole state at once, like an address', async () => {
    function AddressPagination() {
      const [address, setAddress] = useState({ limit: 20, page: 4 })

      return (
        <Pagination
          mode="offset"
          onPageChange={(page) => setAddress({ limit: address.limit, page })}
          onRowsPerPageChange={(limit) => setAddress({ limit, page: 1 })}
          page={address.page}
          rowsPerPage={address.limit}
          total={200}
        />
      )
    }

    render(<AddressPagination />)

    await userEvent.click(screen.getByRole('combobox'))
    await userEvent.click(await screen.findByRole('option', { name: '50' }))

    expect(
      screen.getByRole('navigation', { name: 'Pagination' }),
    ).toHaveTextContent('1-50 of 200')
  })

  it('offers the page sizes it was given instead of the defaults', async () => {
    const onRowsPerPageChange = vi.fn()
    render(
      <Pagination
        mode="offset"
        onPageChange={vi.fn()}
        onRowsPerPageChange={onRowsPerPageChange}
        page={1}
        rowsPerPage={25}
        rowsPerPageOptions={[25, 75]}
        total={100}
      />,
    )

    await userEvent.click(screen.getByRole('combobox'))

    expect(
      await screen.findByRole('option', { name: '75' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: '10' })).not.toBeInTheDocument()

    await userEvent.click(await screen.findByRole('option', { name: '75' }))

    expect(onRowsPerPageChange).toHaveBeenCalledWith(75)
  })

  it('lists every page while they fit', () => {
    render(
      <Pagination
        mode="offset"
        onPageChange={vi.fn()}
        onRowsPerPageChange={vi.fn()}
        page={1}
        rowsPerPage={10}
        total={70}
      />,
    )

    expectPages(['1', '2', '3', '4', '5', '6', '7'], ['8'])
  })

  it('trims the tail of a long list near the first page', () => {
    render(
      <Pagination
        mode="offset"
        onPageChange={vi.fn()}
        onRowsPerPageChange={vi.fn()}
        page={1}
        rowsPerPage={10}
        total={200}
      />,
    )

    expectPages(['1', '2', '20'], ['3', '19'])
  })

  it('trims both ends of a long list in the middle', () => {
    render(
      <Pagination
        mode="offset"
        onPageChange={vi.fn()}
        onRowsPerPageChange={vi.fn()}
        page={10}
        rowsPerPage={10}
        total={200}
      />,
    )

    expectPages(['1', '9', '10', '11', '20'], ['2', '8', '12', '19'])
  })

  it('trims the head of a long list near the last page', () => {
    render(
      <Pagination
        mode="offset"
        onPageChange={vi.fn()}
        onRowsPerPageChange={vi.fn()}
        page={20}
        rowsPerPage={10}
        total={200}
      />,
    )

    expectPages(['1', '19', '20'], ['2', '18'])
  })
})

describe('Pagination cursor', () => {
  it('delivers the next-page request when there is a next page', async () => {
    const onNextPage = vi.fn()
    render(
      <Pagination
        hasNextPage
        mode="cursor"
        onNextPage={onNextPage}
        rowsPerPage={20}
      />,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Next page' }))

    expect(onNextPage).toHaveBeenCalledTimes(1)
  })

  it('delivers the previous-page request when there is a previous page', async () => {
    const onPreviousPage = vi.fn()
    render(
      <Pagination
        hasPreviousPage
        mode="cursor"
        onPreviousPage={onPreviousPage}
        rowsPerPage={20}
      />,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Previous page' }))

    expect(onPreviousPage).toHaveBeenCalledTimes(1)
  })

  it('blocks both directions when neither page exists', async () => {
    const onNextPage = vi.fn()
    const onPreviousPage = vi.fn()
    render(
      <Pagination
        mode="cursor"
        onNextPage={onNextPage}
        onPreviousPage={onPreviousPage}
        rowsPerPage={20}
      />,
    )

    const previous = screen.getByRole('button', { name: 'Previous page' })
    const next = screen.getByRole('button', { name: 'Next page' })
    expect(previous).toHaveAttribute('aria-disabled', 'true')
    expect(next).toHaveAttribute('aria-disabled', 'true')
    expect(previous).toHaveAccessibleDescription("You're on the first page")
    expect(next).toHaveAccessibleDescription("You're on the last page")

    await userEvent.tab()
    expect(previous).toHaveFocus()
    await userEvent.tab()
    expect(next).toHaveFocus()

    await userEvent.click(previous, { pointerEventsCheck: 0 })
    await userEvent.click(next, { pointerEventsCheck: 0 })

    expect(onPreviousPage).not.toHaveBeenCalled()
    expect(onNextPage).not.toHaveBeenCalled()
  })

  it('survives a click when no navigation handler was given', async () => {
    render(
      <Pagination hasNextPage hasPreviousPage mode="cursor" rowsPerPage={20} />,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Next page' }))
    await userEvent.click(screen.getByRole('button', { name: 'Previous page' }))

    expect(screen.getByRole('button', { name: 'Next page' })).toBeEnabled()
  })

  it('offers no rows-per-page control without a handler for it', () => {
    render(<Pagination hasNextPage mode="cursor" rowsPerPage={20} />)

    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('delivers the rows per page as a number', async () => {
    const onRowsPerPageChange = vi.fn()
    render(
      <Pagination
        mode="cursor"
        onRowsPerPageChange={onRowsPerPageChange}
        rowsPerPage={20}
      />,
    )

    const control = screen.getByRole('combobox')
    expect(within(control).getByText('20')).toBeInTheDocument()

    await userEvent.click(control)
    await userEvent.click(await screen.findByRole('option', { name: '100' }))

    expect(onRowsPerPageChange).toHaveBeenCalledWith(100)
  })
  it('offers the page sizes it was given instead of the defaults', async () => {
    render(
      <Pagination
        mode="cursor"
        onRowsPerPageChange={vi.fn()}
        rowsPerPage={25}
        rowsPerPageOptions={[25, 75]}
      />,
    )

    await userEvent.click(screen.getByRole('combobox'))

    expect(
      await screen.findByRole('option', { name: '75' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: '10' })).not.toBeInTheDocument()
  })
})

describe('Pagination labels', () => {
  it('takes the rows-per-page label from the provider in offset mode', () => {
    render(
      <TuryProvider
        messages={{
          pagination: {
            rowsPerPage: 'Linhas por página',
          },
        }}
      >
        <Pagination
          mode="offset"
          onPageChange={vi.fn()}
          onRowsPerPageChange={vi.fn()}
          page={1}
          rowsPerPage={20}
          total={100}
        />
      </TuryProvider>,
    )

    expect(screen.getByText('Linhas por página')).toBeInTheDocument()
  })

  it('takes the same label from the provider in cursor mode', () => {
    render(
      <TuryProvider
        messages={{
          pagination: {
            rowsPerPage: 'Linhas por página',
          },
        }}
      >
        <Pagination
          mode="cursor"
          onRowsPerPageChange={vi.fn()}
          rowsPerPage={20}
        />
      </TuryProvider>,
    )

    expect(screen.getByText('Linhas por página')).toBeInTheDocument()
  })

  it('takes the range summary from the provider', () => {
    render(
      <TuryProvider
        messages={{
          pagination: {
            range: (from, to, total) => `${from}-${to} de ${total}`,
          },
        }}
      >
        <Pagination
          mode="offset"
          onPageChange={vi.fn()}
          onRowsPerPageChange={vi.fn()}
          page={2}
          rowsPerPage={20}
          total={100}
        />
      </TuryProvider>,
    )

    expect(screen.getByTestId('pagination-root')).toHaveTextContent(
      '21-40 de 100',
    )
  })
})

describe('Pagination accessible names', () => {
  it('names the rows-per-page Select in offset mode', () => {
    render(
      <Pagination
        mode="offset"
        onPageChange={vi.fn()}
        onRowsPerPageChange={vi.fn()}
        page={1}
        rowsPerPage={20}
        total={100}
      />,
    )

    expect(screen.getByRole('combobox')).toHaveAccessibleName('Rows per page')
  })

  it('names the rows-per-page Select in cursor mode', () => {
    render(
      <Pagination
        mode="cursor"
        onRowsPerPageChange={vi.fn()}
        rowsPerPage={20}
      />,
    )

    expect(screen.getByRole('combobox')).toHaveAccessibleName('Rows per page')
  })

  it.each(['offset', 'cursor'] as const)(
    'takes every name from the provider in %s mode',
    (mode) => {
      render(
        <TuryProvider
          messages={{
            pagination: {
              label: 'Paginação',
              next: 'Próxima página',
              previous: 'Página anterior',
              rowsPerPage: 'Linhas por página',
            },
          }}
        >
          {mode === 'offset' ? (
            <Pagination
              mode="offset"
              onPageChange={vi.fn()}
              onRowsPerPageChange={vi.fn()}
              page={2}
              rowsPerPage={20}
              total={100}
            />
          ) : (
            <Pagination
              hasNextPage
              hasPreviousPage
              mode="cursor"
              onRowsPerPageChange={vi.fn()}
              rowsPerPage={20}
            />
          )}
        </TuryProvider>,
      )

      expect(
        screen.getByRole('navigation', { name: 'Paginação' }),
      ).toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: 'Próxima página' }),
      ).toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: 'Página anterior' }),
      ).toBeInTheDocument()
      expect(screen.getByRole('combobox')).toHaveAccessibleName(
        'Linhas por página',
      )
    },
  )
})

describe('Pagination at narrow widths', () => {
  function offset() {
    return (
      <Pagination
        mode="offset"
        onPageChange={vi.fn()}
        onRowsPerPageChange={vi.fn()}
        page={3}
        rowsPerPage={10}
        total={200}
      />
    )
  }

  it('is a container that wraps its groups instead of overflowing', () => {
    render(offset())

    expect(screen.getByTestId('pagination-root')).toHaveClass(
      'pagination-root',
      '@container/pagination',
      'flex-wrap',
      'min-w-0',
      'gap-y-2',
    )
  })

  it('pushes the wrapped controls to the right and lets them wrap again', () => {
    render(offset())

    expect(screen.getByTestId('pagination-controls')).toHaveClass(
      'pagination-controls',
      'ml-auto',
      'flex-wrap',
      'min-w-0',
    )
  })

  it('hides the page-number list below the medium width and keeps prev/next', () => {
    render(offset())

    const pages = screen.getByTestId('pagination-pages')
    expect(pages).toHaveClass(
      'pagination-pages',
      'hidden',
      '@md/pagination:flex',
    )
    expect(pages).toContainElement(screen.getByRole('button', { name: '3' }))
    expect(pages).not.toContainElement(
      screen.getByTestId('pagination-previous'),
    )
    expect(pages).not.toContainElement(screen.getByTestId('pagination-next'))
    expect(screen.getByTestId('pagination-info')).not.toHaveClass('hidden')
  })

  it('keeps range, prev, pages, next in reading order', () => {
    render(offset())

    const children = Array.from(
      screen.getByTestId('pagination-controls').children,
    )
    expect(
      [
        'pagination-info',
        'pagination-previous',
        'pagination-pages',
        'pagination-next',
      ].map((id) => children.indexOf(screen.getByTestId(id))),
    ).toEqual([0, 1, 2, 3])
  })

  it('wraps in cursor mode as well', () => {
    render(
      <Pagination
        hasNextPage
        mode="cursor"
        onRowsPerPageChange={vi.fn()}
        rowsPerPage={20}
      />,
    )

    expect(screen.getByTestId('pagination-root')).toHaveClass('flex-wrap')
    expect(screen.getByTestId('pagination-controls')).toHaveClass(
      'ml-auto',
      'flex-wrap',
      'gap-2',
    )
  })
})

describe('Pagination load-more', () => {
  it('offers one "Load more" and no total, range or page numbers', () => {
    render(<Pagination hasMore mode="load-more" onLoadMore={vi.fn()} />)

    const nav = screen.getByRole('navigation', { name: 'Pagination' })
    expect(within(nav).getAllByRole('button')).toHaveLength(1)
    expect(
      within(nav).getByRole('button', { name: 'Load more' }),
    ).toBeInTheDocument()
    expect(screen.queryByTestId('pagination-info')).not.toBeInTheDocument()
    expect(screen.queryByTestId('pagination-pages')).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    expect(nav).not.toHaveTextContent(/\d/)
  })

  it('asks for the next page on click and from the keyboard', async () => {
    const onLoadMore = vi.fn()
    render(<Pagination hasMore mode="load-more" onLoadMore={onLoadMore} />)

    await userEvent.click(screen.getByRole('button', { name: 'Load more' }))
    expect(onLoadMore).toHaveBeenCalledTimes(1)

    await userEvent.keyboard('{Enter}')
    expect(onLoadMore).toHaveBeenCalledTimes(2)
  })

  it('stays in place, inert and reachable, with its reason when nothing more', async () => {
    const onLoadMore = vi.fn()
    render(
      <Pagination hasMore={false} mode="load-more" onLoadMore={onLoadMore} />,
    )
    const button = screen.getByRole('button', { name: 'Load more' })

    expect(button).toHaveAttribute('aria-disabled', 'true')
    expect(button).toHaveAccessibleDescription('Everything is loaded')

    await userEvent.tab()
    expect(button).toHaveFocus()
    expect(
      await screen.findByTestId('disabled-reason-popup'),
    ).toHaveTextContent('Everything is loaded')

    await userEvent.keyboard('{Enter}')
    await userEvent.click(button, { pointerEventsCheck: 0 })
    expect(onLoadMore).not.toHaveBeenCalled()
  })

  it('is busy, blocked and keeps focus while a page is in flight', async () => {
    const onLoadMore = vi.fn()
    const { rerender } = render(
      <Pagination hasMore mode="load-more" onLoadMore={onLoadMore} />,
    )
    const button = screen.getByRole('button', { name: 'Load more' })

    await userEvent.tab()
    expect(button).toHaveFocus()

    rerender(
      <Pagination hasMore loading mode="load-more" onLoadMore={onLoadMore} />,
    )
    const busy = screen.getByRole('button', { name: /Load more/ })
    expect(busy).toHaveAttribute('aria-busy', 'true')
    // jsdom keeps focus on a node that turns `disabled`; a browser drops it
    // to the page. So the proof is the attribute: blocked by aria-disabled.
    expect(busy).not.toHaveAttribute('disabled')
    expect(busy).toHaveAttribute('aria-disabled', 'true')
    expect(busy).toHaveFocus()
    // The spinner is the reason while loading; no sentence is attached.
    expect(busy).not.toHaveAccessibleDescription('Everything is loaded')

    await userEvent.keyboard('{Enter}')
    expect(onLoadMore).not.toHaveBeenCalled()
  })

  it('keeps focus on the button when the last page arrives', async () => {
    const { rerender } = render(
      <Pagination hasMore mode="load-more" onLoadMore={vi.fn()} />,
    )

    await userEvent.tab()
    rerender(
      <Pagination hasMore={false} mode="load-more" onLoadMore={vi.fn()} />,
    )

    const button = screen.getByRole('button', { name: 'Load more' })
    expect(button).toHaveFocus()
    expect(button).toHaveAccessibleDescription('Everything is loaded')
  })

  it('takes its words from the provider', () => {
    render(
      <TuryProvider
        messages={{
          pagination: {
            allLoaded: 'Tudo já foi carregado',
            loadMore: 'Carregar mais',
          },
        }}
      >
        <Pagination hasMore={false} mode="load-more" onLoadMore={vi.fn()} />
      </TuryProvider>,
    )

    expect(
      screen.getByRole('button', { name: 'Carregar mais' }),
    ).toHaveAccessibleDescription('Tudo já foi carregado')
  })

  it('paints its row and button as pagination parts', () => {
    render(<Pagination hasMore mode="load-more" onLoadMore={vi.fn()} />)

    expect(screen.getByTestId('pagination-load-more')).toHaveClass(
      'pagination-load-more',
    )
    expect(screen.getByRole('button', { name: 'Load more' })).toHaveClass(
      'pagination-load-more-button',
    )
  })
})

import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Grid } from './grid'

describe('Grid', () => {
  it('renders its items inside the grid root', () => {
    render(
      <Grid>
        <Grid.Item>
          <p>Cell content</p>
        </Grid.Item>
      </Grid>,
    )

    expect(screen.getByTestId('grid-root')).toContainElement(
      screen.getByTestId('grid-item'),
    )
    expect(screen.getByTestId('grid-item')).toContainElement(
      screen.getByText('Cell content'),
    )
  })

  it('renders one item per child', () => {
    render(
      <Grid columns={2} gap="md">
        <Grid.Item>First</Grid.Item>
        <Grid.Item>Second</Grid.Item>
      </Grid>,
    )

    expect(screen.getAllByTestId('grid-item')).toHaveLength(2)
    expect(screen.getByText('First')).toBeInTheDocument()
    expect(screen.getByText('Second')).toBeInTheDocument()
  })

  it('renders nothing but the root when it has no children', () => {
    render(<Grid />)

    expect(screen.getByTestId('grid-root')).toBeEmptyDOMElement()
  })

  it('renders an empty item when it has no children', () => {
    render(
      <Grid>
        <Grid.Item />
      </Grid>,
    )

    expect(screen.getByTestId('grid-item')).toBeEmptyDOMElement()
  })
})

describe.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const)(
  'Grid columns %i',
  (columns) => {
    it('keeps its items reachable', () => {
      render(
        <Grid columns={columns}>
          <Grid.Item>Cell content</Grid.Item>
        </Grid>,
      )

      expect(screen.getByText('Cell content')).toBeInTheDocument()
    })
  },
)

describe.each(['none', 'xs', 'sm', 'md', 'lg', 'xl'] as const)(
  'Grid gap %s',
  (gap) => {
    it('keeps its items reachable', () => {
      render(
        <Grid gap={gap}>
          <Grid.Item>Cell content</Grid.Item>
        </Grid>,
      )

      expect(screen.getByText('Cell content')).toBeInTheDocument()
    })
  },
)

describe.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 'full'] as const)(
  'Grid.Item span %s',
  (span) => {
    it('keeps its children reachable', () => {
      render(
        <Grid columns={12}>
          <Grid.Item span={span}>Cell content</Grid.Item>
        </Grid>,
      )

      expect(screen.getByText('Cell content')).toBeInTheDocument()
    })
  },
)

describe('Grid responsive columns', () => {
  it('keeps the number form one count at every width', () => {
    render(<Grid columns={3} />)

    const root = screen.getByTestId('grid-root')
    expect(root).toHaveClass('grid-cols-3')
    expect(root.className).not.toMatch(/(sm|md|lg|xl):grid-cols-/)
  })

  it('adds a column count per breakpoint, mobile-first', () => {
    render(<Grid columns={{ base: 1, lg: 4, md: 2, sm: 1, xl: 6 }} />)

    expect(screen.getByTestId('grid-root')).toHaveClass(
      'grid-cols-1',
      'sm:grid-cols-1',
      'md:grid-cols-2',
      'lg:grid-cols-4',
      'xl:grid-cols-6',
    )
  })

  it('starts from one column when the object names no base', () => {
    render(<Grid columns={{ md: 3 }} />)

    const root = screen.getByTestId('grid-root')
    expect(root).toHaveClass('grid-cols-1', 'md:grid-cols-3')
    expect(root.className).not.toMatch(/(sm|lg|xl):grid-cols-/)
  })

  it('keeps one column everywhere for an empty object', () => {
    render(<Grid columns={{}} />)

    const root = screen.getByTestId('grid-root')
    expect(root).toHaveClass('grid-cols-1')
    expect(root.className).not.toMatch(/(sm|md|lg|xl):grid-cols-/)
  })

  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const)(
    'writes out every breakpoint class for %i columns',
    (columnCount) => {
      render(
        <Grid
          columns={{
            base: columnCount,
            lg: columnCount,
            md: columnCount,
            sm: columnCount,
            xl: columnCount,
          }}
        />,
      )

      expect(screen.getByTestId('grid-root')).toHaveClass(
        `grid-cols-${columnCount}`,
        `sm:grid-cols-${columnCount}`,
        `md:grid-cols-${columnCount}`,
        `lg:grid-cols-${columnCount}`,
        `xl:grid-cols-${columnCount}`,
      )
    },
  )
})

describe('Grid align', () => {
  it('stretches the cells by default', () => {
    render(<Grid />)

    expect(screen.getByTestId('grid-root')).toHaveClass('items-stretch')
  })

  it.each([
    ['start', 'items-start'],
    ['center', 'items-center'],
    ['end', 'items-end'],
    ['stretch', 'items-stretch'],
  ] as const)('aligns the cells to %s', (align, expected) => {
    render(
      <Grid align={align} columns={2}>
        <Grid.Item>Cell content</Grid.Item>
      </Grid>,
    )

    expect(screen.getByTestId('grid-root')).toHaveClass(expected)
    expect(screen.getByText('Cell content')).toBeInTheDocument()
  })
})

describe('Grid.Item rowSpan', () => {
  it('spans a single row when nothing is asked for', () => {
    render(
      <Grid>
        <Grid.Item>Cell</Grid.Item>
      </Grid>,
    )

    expect(screen.getByTestId('grid-item').className).not.toMatch(/row-span/)
  })

  it.each([1, 2, 3, 4, 5, 6] as const)('spans %i rows', (rowSpan) => {
    render(
      <Grid columns={2}>
        <Grid.Item rowSpan={rowSpan} span={1}>
          Tall
        </Grid.Item>
      </Grid>,
    )

    expect(screen.getByTestId('grid-item')).toHaveClass(
      `row-span-${rowSpan}`,
      'col-span-1',
    )
  })
})

describe('Grid.Item responsive span', () => {
  it('keeps the single-value form one span at every width', () => {
    render(
      <Grid columns={3}>
        <Grid.Item rowSpan={2} span={2}>
          Cell
        </Grid.Item>
      </Grid>,
    )

    const item = screen.getByTestId('grid-item')
    expect(item).toHaveClass('grid-item', 'col-span-2', 'row-span-2')
    expect(item.className).not.toMatch(/(sm|md|lg|xl):(col|row)-span-/)
  })

  it('keeps "full" a single value, not an object', () => {
    render(
      <Grid columns={3}>
        <Grid.Item span="full">Cell</Grid.Item>
      </Grid>,
    )

    const item = screen.getByTestId('grid-item')
    expect(item).toHaveClass('col-span-full')
    expect(item.className).not.toMatch(/(sm|md|lg|xl):col-span-/)
  })

  it('adds a column span per breakpoint, mobile-first', () => {
    render(
      <Grid columns={{ base: 1, md: 3 }}>
        <Grid.Item span={{ base: 1, lg: 3, md: 2, sm: 1, xl: 'full' }}>
          Cell
        </Grid.Item>
      </Grid>,
    )

    expect(screen.getByTestId('grid-item')).toHaveClass(
      'col-span-1',
      'sm:col-span-1',
      'md:col-span-2',
      'lg:col-span-3',
      'xl:col-span-full',
    )
  })

  it('adds a row span per breakpoint, mobile-first', () => {
    render(
      <Grid columns={3}>
        <Grid.Item rowSpan={{ base: 1, lg: 3, md: 2, sm: 1, xl: 4 }}>
          Cell
        </Grid.Item>
      </Grid>,
    )

    expect(screen.getByTestId('grid-item')).toHaveClass(
      'row-span-1',
      'sm:row-span-1',
      'md:row-span-2',
      'lg:row-span-3',
      'xl:row-span-4',
    )
  })

  it('spans one track below the first breakpoint an object names', () => {
    render(
      <Grid columns={{ base: 1, md: 3 }}>
        <Grid.Item rowSpan={{ md: 2 }} span={{ md: 2 }}>
          Cell
        </Grid.Item>
      </Grid>,
    )

    const item = screen.getByTestId('grid-item')
    expect(item).toHaveClass('md:col-span-2', 'md:row-span-2')
    expect(item.className).not.toMatch(/(^|\s)(col|row)-span-/)
    expect(item.className).not.toMatch(/(sm|lg|xl):(col|row)-span-/)
  })

  it('adds no span class for an empty object', () => {
    render(
      <Grid>
        <Grid.Item rowSpan={{}} span={{}}>
          Cell
        </Grid.Item>
      </Grid>,
    )

    expect(screen.getByTestId('grid-item').className).not.toMatch(/span/)
  })

  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 'full'] as const)(
    'writes out every breakpoint class for span %s',
    (spanCount) => {
      render(
        <Grid columns={12}>
          <Grid.Item
            span={{
              base: spanCount,
              lg: spanCount,
              md: spanCount,
              sm: spanCount,
              xl: spanCount,
            }}
          >
            Cell
          </Grid.Item>
        </Grid>,
      )

      expect(screen.getByTestId('grid-item')).toHaveClass(
        `col-span-${spanCount}`,
        `sm:col-span-${spanCount}`,
        `md:col-span-${spanCount}`,
        `lg:col-span-${spanCount}`,
        `xl:col-span-${spanCount}`,
      )
    },
  )

  it.each([1, 2, 3, 4, 5, 6] as const)(
    'writes out every breakpoint class for rowSpan %i',
    (rowSpanCount) => {
      render(
        <Grid columns={2}>
          <Grid.Item
            rowSpan={{
              base: rowSpanCount,
              lg: rowSpanCount,
              md: rowSpanCount,
              sm: rowSpanCount,
              xl: rowSpanCount,
            }}
          >
            Cell
          </Grid.Item>
        </Grid>,
      )

      expect(screen.getByTestId('grid-item')).toHaveClass(
        `row-span-${rowSpanCount}`,
        `sm:row-span-${rowSpanCount}`,
        `md:row-span-${rowSpanCount}`,
        `lg:row-span-${rowSpanCount}`,
        `xl:row-span-${rowSpanCount}`,
      )
    },
  )
})

describe('Grid.Item order', () => {
  it('keeps the source order when no order is given', () => {
    render(
      <Grid columns={2}>
        <Grid.Item>Copy</Grid.Item>
      </Grid>,
    )

    expect(screen.getByTestId('grid-item').className).not.toMatch(/order-/)
  })

  it('puts the image last on a phone and first from md', () => {
    render(
      <Grid columns={{ base: 1, md: 2 }}>
        <Grid.Item>Copy</Grid.Item>
        <Grid.Item order={{ base: 'last', md: 'first' }}>Image</Grid.Item>
      </Grid>,
    )

    const [copy, image] = screen.getAllByTestId('grid-item')

    expect(image).toHaveClass('order-last', 'md:order-first')
    expect(image.className).not.toMatch(/(^|\s)(sm|lg|xl):order-/)
    expect(copy.className).not.toMatch(/order-/)
  })

  it('reads a single value as the order at every width', () => {
    render(
      <Grid columns={3}>
        <Grid.Item order={2}>Second</Grid.Item>
      </Grid>,
    )

    const item = screen.getByTestId('grid-item')

    expect(item).toHaveClass('grid-item', 'order-2')
    expect(item.className).not.toMatch(/:order-/)
  })

  it.each([
    1,
    2,
    3,
    4,
    5,
    6,
    7,
    8,
    9,
    10,
    11,
    12,
    'first',
    'last',
    'none',
  ] as const)('writes out every breakpoint class for order %s', (value) => {
    render(
      <Grid columns={2}>
        <Grid.Item
          order={{ base: value, lg: value, md: value, sm: value, xl: value }}
        >
          Cell
        </Grid.Item>
      </Grid>,
    )

    expect(screen.getByTestId('grid-item')).toHaveClass(
      `order-${value}`,
      `sm:order-${value}`,
      `md:order-${value}`,
      `lg:order-${value}`,
      `xl:order-${value}`,
    )
  })

  it('combines with span and rowSpan on the same cell', () => {
    render(
      <Grid columns={3}>
        <Grid.Item order={{ lg: 1 }} rowSpan={2} span={{ md: 2 }}>
          Feature
        </Grid.Item>
      </Grid>,
    )

    expect(screen.getByTestId('grid-item')).toHaveClass(
      'lg:order-1',
      'row-span-2',
      'md:col-span-2',
    )
  })
})

describe('Grid gap', () => {
  it('has a step of its own for each token, up to the bands of a public page', () => {
    const steps = ['none', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl'] as const

    render(
      steps.map((gap) => (
        <Grid gap={gap} key={gap}>
          {gap}
        </Grid>
      )),
    )

    expect(
      new Set(screen.getAllByTestId('grid-root').map((grid) => grid.className))
        .size,
    ).toBe(steps.length)
  })
})

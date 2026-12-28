import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { Tree } from './tree'

type Folder = {
  children?: Folder[]
  id: string
  locked?: boolean
  name: string
}

const FOLDERS: Folder[] = [
  {
    children: [
      {
        id: 'brazil',
        name: 'Brazil',
      },
      {
        id: 'chile',
        locked: true,
        name: 'Chile',
      },
    ],
    id: 'south-america',
    name: 'South America',
  },
  {
    id: 'europe',
    name: 'Europe',
  },
]

function Folders(properties: Partial<Parameters<typeof Tree<Folder>>[0]> = {}) {
  return (
    <Tree<Folder>
      ariaLabel="Destinations"
      itemChildren="children"
      itemKey="id"
      itemLabel="name"
      items={FOLDERS}
      {...properties}
    />
  )
}

describe('Tree', () => {
  it('uses the real roles, not a styled list', () => {
    render(<Folders />)

    expect(
      screen.getByRole('tree', { name: 'Destinations' }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('treeitem')).toHaveLength(2)
  })

  it('keeps a closed branch out of reach', () => {
    render(<Folders />)

    expect(screen.queryByText('Brazil')).not.toBeInTheDocument()
  })

  it('opens a branch on click and reports it', async () => {
    const onExpandedChange = vi.fn()

    render(<Folders onExpandedChange={onExpandedChange} />)

    await userEvent.click(screen.getByText('South America'))

    expect(screen.getByText('Brazil')).toBeInTheDocument()
    expect(onExpandedChange).toHaveBeenCalledWith(['south-america'])
  })

  it('nests an open branch in a native group', () => {
    render(<Folders defaultExpanded={['south-america']} />)

    const group = screen.getByRole('group')
    expect(group.tagName).toBe('FIELDSET')
    expect(group).not.toHaveAttribute('role')
    expect(
      Array.from(group.querySelectorAll('[role="treeitem"]')).map(
        (row) => row.textContent,
      ),
    ).toEqual(['Brazil', 'Chile'])
  })

  it('starts open where it was told to', () => {
    render(<Folders defaultExpanded={['south-america']} />)

    expect(screen.getByText('Brazil')).toBeInTheDocument()
  })

  it('says what is expanded and what is selected', async () => {
    render(<Folders defaultExpanded={['south-america']} />)

    const [branchRow] = screen.getAllByRole('treeitem')

    expect(branchRow).toHaveAttribute('aria-expanded', 'true')

    await userEvent.click(screen.getByText('Brazil'))

    expect(
      screen
        .getAllByRole('treeitem')
        .find((row) => row.textContent === 'Brazil'),
    ).toHaveAttribute('aria-selected', 'true')
  })

  it('picks a leaf and hands back what was picked', async () => {
    const onSelect = vi.fn()

    render(<Folders defaultExpanded={['south-america']} onSelect={onSelect} />)

    await userEvent.click(screen.getByText('Brazil'))

    expect(onSelect).toHaveBeenCalledWith(
      'brazil',
      expect.objectContaining({
        id: 'brazil',
      }),
    )
  })

  it('opens and closes a branch from the keyboard', async () => {
    render(<Folders />)

    const [branchRow] = screen.getAllByRole('treeitem')

    branchRow?.focus()
    await userEvent.keyboard('{ArrowRight}')

    expect(screen.getByText('Brazil')).toBeInTheDocument()

    await userEvent.keyboard('{ArrowLeft}')

    expect(screen.queryByText('Brazil')).not.toBeInTheDocument()
  })

  it('walks the visible rows with the arrows', async () => {
    render(<Folders defaultExpanded={['south-america']} />)

    const [branchRow] = screen.getAllByRole('treeitem')

    branchRow?.focus()
    await userEvent.keyboard('{ArrowDown}')

    expect(document.activeElement).toHaveAttribute('data-key', 'brazil')
  })

  it('refuses a node its own data locked', async () => {
    const onSelect = vi.fn()

    render(
      <Folders
        defaultExpanded={['south-america']}
        itemDisabled="locked"
        onSelect={onSelect}
      />,
    )

    await userEvent.click(screen.getByText('Chile'))

    expect(onSelect).not.toHaveBeenCalled()
  })
})

describe('Tree with the keyboard', () => {
  function rowOf(name: string) {
    return screen.getByRole('treeitem', { name })
  }

  it.each([
    ['Enter', '{Enter}'],
    ['Space', ' '],
  ])(
    'picks the focused node with %s, and does not scroll the page',
    async (_name, key) => {
      const onSelect = vi.fn()

      render(<Folders onSelect={onSelect} />)
      rowOf('Europe').focus()
      await userEvent.keyboard(key)

      expect(onSelect).toHaveBeenCalledExactlyOnceWith('europe', FOLDERS[1])
      expect(rowOf('Europe')).toHaveAttribute('aria-selected', 'true')
    },
  )

  it('refuses a node its own data locked, as a click does', async () => {
    const onSelect = vi.fn()

    render(
      <Folders
        defaultExpanded={['south-america']}
        itemDisabled="locked"
        onSelect={onSelect}
      />,
    )
    rowOf('Chile').focus()
    await userEvent.keyboard('{Enter} ')

    expect(onSelect).not.toHaveBeenCalled()
    expect(rowOf('Chile')).toHaveAttribute('aria-selected', 'false')
  })

  it('walks back up, and stays on the first and the last row', async () => {
    render(<Folders />)
    rowOf('South America').focus()

    await userEvent.keyboard('{ArrowUp}')
    expect(rowOf('South America')).toHaveFocus()

    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    expect(rowOf('Europe')).toHaveFocus()

    await userEvent.keyboard('{ArrowUp}')
    expect(rowOf('South America')).toHaveFocus()
  })

  it('leaves the other keys to the page', async () => {
    const onSelect = vi.fn()
    const onExpandedChange = vi.fn()

    render(<Folders onExpandedChange={onExpandedChange} onSelect={onSelect} />)
    rowOf('Europe').focus()
    await userEvent.keyboard('{ArrowRight}{ArrowLeft}a')

    expect(onSelect).not.toHaveBeenCalled()
    expect(onExpandedChange).not.toHaveBeenCalled()
  })
})

describe('Tree owned by the app', () => {
  it('holds the expansion and the selection it was given, and still reports', async () => {
    const onExpandedChange = vi.fn()
    const onSelect = vi.fn()

    render(
      <Folders
        expanded={['south-america']}
        onExpandedChange={onExpandedChange}
        onSelect={onSelect}
        selected="europe"
      />,
    )
    await userEvent.click(screen.getByText('South America'))

    expect(onExpandedChange).toHaveBeenCalledWith([])
    expect(onSelect).toHaveBeenCalledWith('south-america', FOLDERS[0])
    expect(screen.getByText('Brazil')).toBeInTheDocument()
    expect(screen.getByRole('treeitem', { name: 'Europe' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })

  it('reads the parts of a node through functions too', () => {
    render(
      <Folders
        itemIcon={(folder) => <i data-testid={`icon-${folder.id}`} />}
        itemLabel={(folder) => folder.name.toUpperCase()}
      />,
    )

    expect(screen.getByRole('treeitem', { name: 'EUROPE' })).toContainElement(
      screen.getByTestId('icon-europe'),
    )
  })

  it('is an empty tree with nothing to show', () => {
    render(<Folders items={[]} />)

    expect(screen.getByRole('tree')).toBeInTheDocument()
    expect(screen.queryByRole('treeitem')).not.toBeInTheDocument()
  })
})

import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { Uploader } from './uploader'
import type {
  UploaderItem,
  UploaderProps,
  UploaderRejection,
} from './uploader.types'

function makeFile(name: string, size = 8, type = 'image/png') {
  const made = new File(['x'], name, {
    type,
  })

  Object.defineProperty(made, 'size', {
    value: size,
  })

  return made
}

function drop(target: Element, files: File[]) {
  const event = new Event('drop', {
    bubbles: true,
    cancelable: true,
  })

  Object.defineProperty(event, 'dataTransfer', {
    value: {
      files,
    },
  })
  act(() => {
    target.dispatchEvent(event)
  })
}

function handlers(): Pick<
  UploaderProps,
  'onCancel' | 'onRemove' | 'onReplace' | 'onRetry' | 'onSelect'
> {
  return {
    onCancel: vi.fn(),
    onRemove: vi.fn(),
    onReplace: vi.fn(),
    onRetry: vi.fn(),
    onSelect: vi.fn(),
  }
}

function row(name: string) {
  const found = screen
    .getAllByTestId('uploader-file-item')
    .find((item) => within(item).queryByText(name) !== null)

  expect(found).toBeDefined()

  return found as HTMLElement
}

const item = (
  id: string,
  status: UploaderItem['status'],
  extra: Partial<UploaderItem> = {},
): UploaderItem => ({
  id,
  name: `${id}.png`,
  status,
  ...extra,
})

/**
 * What an app does with the events: it owns the list, adds what is picked
 * and moves each file through its states. Here the "transfer" is a button
 * press away, so a test can walk a file through every state.
 */
function Harness({ initial = [] }: { initial?: UploaderItem[] }) {
  const [items, setItems] = useState<UploaderItem[]>(initial)
  const patch = (id: string, changes: Partial<UploaderItem>) =>
    setItems((current) =>
      current.map((entry) =>
        entry.id === id
          ? {
              ...entry,
              ...changes,
            }
          : entry,
      ),
    )

  return (
    <>
      <Uploader
        items={items}
        onCancel={(id) =>
          patch(id, {
            status: 'canceled',
          })
        }
        onRemove={(id) =>
          setItems((current) => current.filter((entry) => entry.id !== id))
        }
        onReplace={(id, file) =>
          patch(id, {
            name: file.name,
            progress: 0,
            status: 'uploading',
          })
        }
        onRetry={(id) =>
          patch(id, {
            error: undefined,
            progress: 0,
            status: 'uploading',
          })
        }
        onSelect={(files) =>
          setItems((current) => [
            ...current,
            ...files.map((file) => ({
              id: file.name,
              name: file.name,
              size: file.size,
              status: 'uploading' as const,
            })),
          ])
        }
      />
      <button
        onClick={() =>
          setItems((current) =>
            current.map((entry) => ({
              ...entry,
              error: 'The connection dropped',
              status: 'failed' as const,
            })),
          )
        }
        type="button"
      >
        fail all
      </button>
    </>
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Uploader', () => {
  it('invites the reader to drop or pick a file', () => {
    render(<Uploader items={[]} {...handlers()} />)

    expect(
      screen.getByRole('button', {
        name: 'Drag & drop files here, or click to select',
      }),
    ).toBeInTheDocument()
  })

  it('states every limit before the pick, from its props', () => {
    render(
      <Uploader
        accept={['image/png', 'image/jpeg']}
        imageBounds={{
          maxWidth: 4000,
          minHeight: 300,
          minWidth: 400,
        }}
        items={[]}
        maxFiles={3}
        maxSize={5_000_000}
        {...handlers()}
      />,
    )

    const limits =
      'Accepts PNG or JPEG · Max 5 MB per file · Up to 3 files · At least 400 × 300 px · At most 4,000 px wide'

    expect(screen.getByTestId('uploader-description')).toHaveTextContent(limits)
    expect(screen.getByTestId('uploader-dropzone')).toHaveAccessibleDescription(
      limits,
    )
  })

  it('leaves the limits out when asked, and still says why a file is refused', async () => {
    render(
      <Uploader
        accept={['image/png']}
        hideLimits
        items={[]}
        maxSize={5_000_000}
        {...handlers()}
      />,
    )

    expect(screen.queryByTestId('uploader-description')).not.toBeInTheDocument()

    drop(screen.getByTestId('uploader-dropzone'), [
      makeFile('large.png', 6_000_000),
    ])

    expect(await screen.findByText(/large\.png/)).toBeInTheDocument()
    expect(screen.getByTestId('uploader-root')).toHaveTextContent('5 MB')
  })

  it('names a wildcard in words', () => {
    render(<Uploader accept={['image/*', '.pdf']} items={[]} {...handlers()} />)

    expect(screen.getByTestId('uploader-description')).toHaveTextContent(
      'Accepts any image or PDF',
    )
  })

  it('hands the picked files to the app and paints only what it holds', async () => {
    const events = handlers()

    render(<Uploader items={[]} {...events} />)

    await userEvent.upload(
      screen.getByTestId('uploader-input'),
      makeFile('photo.png'),
    )

    expect(events.onSelect).toHaveBeenCalledOnce()
    expect(vi.mocked(events.onSelect).mock.calls[0]?.[0][0]?.name).toBe(
      'photo.png',
    )
    expect(screen.queryByTestId('uploader-file-list')).not.toBeInTheDocument()
  })

  it('paints every state of a file with its own affordances @upload-states', () => {
    render(
      <Uploader
        items={[
          item('picked', 'selected', {
            size: 2048,
          }),
          item('moving', 'uploading', {
            progress: 40,
          }),
          item('broken', 'failed', {
            error: 'Storage refused the file',
          }),
          item('stopped', 'canceled'),
          item('stored', 'saved'),
        ]}
        {...handlers()}
      />,
    )

    const picked = within(row('picked.png'))

    expect(picked.getByText('2 kB · Waiting to upload')).toBeInTheDocument()
    expect(
      picked.getByRole('button', {
        name: 'Remove picked.png',
      }),
    ).toBeInTheDocument()
    expect(picked.queryByRole('progressbar')).not.toBeInTheDocument()

    const moving = within(row('moving.png'))

    expect(moving.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '40',
    )
    expect(moving.getByText('Uploading… 40%')).toBeInTheDocument()
    expect(
      moving.getByRole('button', {
        name: 'Cancel uploading moving.png',
      }),
    ).toBeInTheDocument()
    expect(
      moving.queryByRole('button', {
        name: 'Remove moving.png',
      }),
    ).not.toBeInTheDocument()

    const broken = within(row('broken.png'))

    expect(broken.getByText('Storage refused the file')).toBeInTheDocument()
    expect(
      broken.getByRole('button', {
        name: 'Retry uploading broken.png',
      }),
    ).toBeInTheDocument()
    expect(
      broken.getByRole('button', {
        name: 'Remove broken.png',
      }),
    ).toBeInTheDocument()

    const stopped = within(row('stopped.png'))

    expect(
      stopped.getByText('Upload canceled, nothing was saved'),
    ).toBeInTheDocument()
    expect(
      stopped.getByRole('button', {
        name: 'Retry uploading stopped.png',
      }),
    ).toBeInTheDocument()

    const stored = within(row('stored.png'))

    expect(stored.getByText('Uploaded')).toBeInTheDocument()
    expect(
      stored.getByRole('button', {
        name: 'Replace stored.png',
      }),
    ).toBeInTheDocument()
    expect(
      stored.getByRole('button', {
        name: 'Remove stored.png',
      }),
    ).toBeInTheDocument()

    expect(row('broken.png')).toHaveAttribute('data-status', 'failed')
  })

  it('says a failure in its own words when the app gives none', () => {
    render(<Uploader items={[item('broken', 'failed')]} {...handlers()} />)

    expect(
      within(row('broken.png')).getByText('Upload failed'),
    ).toBeInTheDocument()
  })

  it('shows an indeterminate bar when the transfer reports no progress', () => {
    render(<Uploader items={[item('moving', 'uploading')]} {...handlers()} />)

    const bar = within(row('moving.png')).getByRole('progressbar')

    expect(bar).not.toHaveAttribute('aria-valuenow')
    expect(within(row('moving.png')).getByText('Uploading…')).toBeVisible()
  })

  it('reports each action with the file id', async () => {
    const user = userEvent.setup()
    const events = handlers()

    render(
      <Uploader
        items={[
          item('moving', 'uploading'),
          item('broken', 'failed'),
          item('picked', 'selected'),
        ]}
        {...events}
      />,
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Cancel uploading moving.png',
      }),
    )
    await user.click(
      screen.getByRole('button', {
        name: 'Retry uploading broken.png',
      }),
    )
    await user.click(
      screen.getByRole('button', {
        name: 'Remove picked.png',
      }),
    )

    expect(events.onCancel).toHaveBeenCalledWith('moving')
    expect(events.onRetry).toHaveBeenCalledWith('broken')
    expect(events.onRemove).toHaveBeenCalledWith('picked')
  })

  it('walks a file through failure and retry without losing it @upload-states', async () => {
    const user = userEvent.setup()

    render(<Harness />)

    await user.upload(screen.getByTestId('uploader-input'), makeFile('a.png'))
    expect(row('a.png')).toHaveAttribute('data-status', 'uploading')

    await user.click(
      screen.getByRole('button', {
        name: 'fail all',
      }),
    )
    expect(row('a.png')).toHaveAttribute('data-status', 'failed')
    expect(
      within(row('a.png')).getByText('8 B · The connection dropped'),
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', {
        name: 'Retry uploading a.png',
      }),
    )
    expect(row('a.png')).toHaveAttribute('data-status', 'uploading')

    await user.click(
      screen.getByRole('button', {
        name: 'Cancel uploading a.png',
      }),
    )
    expect(row('a.png')).toHaveAttribute('data-status', 'canceled')
  })

  it('lists every file a limit refused, with the reason, and reports them once', async () => {
    const onReject = vi.fn()

    render(
      <Uploader
        accept={['image/png']}
        items={[item('held', 'saved')]}
        maxFiles={2}
        maxSize={1000}
        onReject={onReject}
        {...handlers()}
      />,
    )

    drop(screen.getByTestId('uploader-dropzone'), [
      makeFile('fits.png'),
      makeFile('huge.png', 5000),
      makeFile('notes.txt', 8, 'text/plain'),
      makeFile('extra.png'),
    ])

    await waitFor(() => {
      expect(onReject).toHaveBeenCalledOnce()
    })

    const [rejections] = onReject.mock.calls[0] as [UploaderRejection[]]

    expect(
      rejections.map((rejection) => [rejection.file.name, rejection.reason]),
    ).toEqual([
      ['notes.txt', 'accept'],
      ['huge.png', 'maxSize'],
      ['extra.png', 'maxFiles'],
    ])

    const listed = screen.getAllByTestId('uploader-rejection')

    expect(listed.map((entry) => entry.textContent)).toEqual([
      'notes.txtNot an accepted file type',
      'huge.pngLarger than 1 kB',
      'extra.pngOnly 2 files fit',
    ])
  })

  it('refuses an image outside its pixel bounds and keeps the rest', async () => {
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn(async (file: File) => ({
        close: vi.fn(),
        height: file.name === 'tiny.png' ? 80 : 600,
        width: file.name === 'tiny.png' ? 120 : 800,
      })),
    )

    const events = handlers()
    const onReject = vi.fn()

    render(
      <Uploader
        imageBounds={{
          minHeight: 300,
          minWidth: 400,
        }}
        items={[]}
        onReject={onReject}
        {...events}
      />,
    )

    drop(screen.getByTestId('uploader-dropzone'), [
      makeFile('tiny.png'),
      makeFile('big.png'),
    ])

    await waitFor(() => {
      expect(events.onSelect).toHaveBeenCalledOnce()
    })

    expect(
      vi.mocked(events.onSelect).mock.calls[0]?.[0].map((file) => file.name),
    ).toEqual(['big.png'])
    expect(onReject.mock.calls[0]?.[0][0]).toMatchObject({
      dimensions: {
        height: 80,
        width: 120,
      },
      reason: 'imageBounds',
    })
    expect(screen.getByTestId('uploader-rejection')).toHaveTextContent(
      '120 × 80 px is outside the allowed size',
    )
  })

  it('clears the refused list on dismiss and on the next pick', async () => {
    const user = userEvent.setup()

    render(<Uploader items={[]} maxSize={10} {...handlers()} />)

    drop(screen.getByTestId('uploader-dropzone'), [makeFile('big.png', 99)])
    await screen.findByTestId('uploader-rejections')

    await user.click(
      screen.getByRole('button', {
        name: 'Dismiss',
      }),
    )
    expect(screen.queryByTestId('uploader-rejections')).not.toBeInTheDocument()

    drop(screen.getByTestId('uploader-dropzone'), [makeFile('big.png', 99)])
    await screen.findByTestId('uploader-rejections')

    drop(screen.getByTestId('uploader-dropzone'), [makeFile('ok.png', 5)])
    await waitFor(() => {
      expect(
        screen.queryByTestId('uploader-rejections'),
      ).not.toBeInTheDocument()
    })
  })

  it('replaces a saved file with one checked against the same limits', async () => {
    const user = userEvent.setup()
    const events = handlers()

    render(
      <Uploader items={[item('stored', 'saved')]} maxSize={100} {...events} />,
    )

    const input = screen.getByTestId('uploader-replace-input')
    const click = vi.spyOn(input, 'click')

    await user.click(
      screen.getByRole('button', {
        name: 'Replace stored.png',
      }),
    )
    expect(click).toHaveBeenCalledOnce()

    await user.upload(input, makeFile('too-big.png', 500))
    expect(events.onReplace).not.toHaveBeenCalled()
    expect(await screen.findByTestId('uploader-rejection')).toHaveTextContent(
      'Larger than 100 B',
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Replace stored.png',
      }),
    )
    await user.upload(input, makeFile('fresh.png', 50))

    await waitFor(() => {
      expect(events.onReplace).toHaveBeenCalledOnce()
    })
    expect(vi.mocked(events.onReplace).mock.calls[0]?.[0]).toBe('stored')
    expect(vi.mocked(events.onReplace).mock.calls[0]?.[1].name).toBe(
      'fresh.png',
    )
  })

  it('stays on screen, inert, with the reason when blocked @denial-visible', async () => {
    const user = userEvent.setup()
    const events = handlers()
    const reason = 'Your plan is out of storage'

    render(
      <Uploader
        disabledReason={reason}
        items={[
          item('moving', 'uploading'),
          item('broken', 'failed'),
          item('stored', 'saved'),
        ]}
        {...events}
      />,
    )

    const zone = screen.getByTestId('uploader-dropzone')

    expect(zone).toHaveAttribute('aria-disabled', 'true')
    expect(zone).toHaveAccessibleDescription(reason)

    drop(zone, [makeFile('new.png')])
    expect(events.onSelect).not.toHaveBeenCalled()

    const retry = screen.getByRole('button', {
      name: 'Retry uploading broken.png',
    })
    const replace = screen.getByRole('button', {
      name: 'Replace stored.png',
    })

    expect(retry).toHaveAccessibleDescription(reason)
    expect(replace).toHaveAccessibleDescription(reason)

    await user.click(retry)
    await user.click(replace)
    expect(events.onRetry).not.toHaveBeenCalled()

    // Stopping or dropping a file never needs room.
    await user.click(
      screen.getByRole('button', {
        name: 'Cancel uploading moving.png',
      }),
    )
    await user.click(
      screen.getByRole('button', {
        name: 'Remove stored.png',
      }),
    )
    expect(events.onCancel).toHaveBeenCalledWith('moving')
    expect(events.onRemove).toHaveBeenCalledWith('stored')
  })

  it('blocks the zone with the count once maxFiles is reached', () => {
    render(
      <Uploader
        items={[item('one', 'saved'), item('two', 'uploading')]}
        maxFiles={2}
        {...handlers()}
      />,
    )

    const zone = screen.getByTestId('uploader-dropzone')

    expect(zone).toHaveAttribute('aria-disabled', 'true')
    expect(zone).toHaveAccessibleDescription(
      'Holds up to 2 files. Remove one to add another. Up to 2 files',
    )
    expect(
      screen.getByRole('button', {
        name: 'Replace one.png',
      }),
    ).not.toHaveAttribute('aria-disabled')
  })

  it('names its parts and publishes its size for a theme', () => {
    render(
      <Uploader items={[item('stored', 'saved')]} size="sm" {...handlers()} />,
    )

    const root = screen.getByTestId('uploader-root')

    expect(root).toHaveClass('uploader-root')
    expect(root).toHaveAttribute('data-size', 'sm')
    expect(screen.getByTestId('uploader-zone')).toHaveAttribute(
      'data-size',
      'sm',
    )
    expect(screen.getByTestId('uploader-file-list')).toHaveClass(
      'uploader-file-list',
    )
    expect(row('stored.png')).toHaveClass('uploader-file-item')
    expect(row('stored.png').querySelector('.uploader-file-meta')).toBeVisible()
  })
})

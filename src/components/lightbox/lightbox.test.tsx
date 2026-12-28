import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { componentMessagesPtBr } from '@turystack/react-i18n'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { Button } from '@/components/button'
import { TuryMessagesProvider } from '@/components/tury-messages-provider'

import { Lightbox } from './lightbox'
import type { LightboxCompareLayout, LightboxImage } from './lightbox.types'

const photos: LightboxImage[] = Array.from(
  {
    length: 8,
  },
  (_, index) => ({
    alt: `Quarto ${index + 1}`,
    caption: index === 0 ? 'Vista da varanda' : undefined,
    id: `photo-${index + 1}`,
    src: `https://example.test/photo-${index + 1}.jpg`,
  }),
)

const inspection: LightboxImage[] = [
  {
    alt: 'Parede antes do reparo',
    id: 'before',
    src: 'https://example.test/before.jpg',
  },
  {
    alt: 'Parede depois do reparo',
    id: 'after',
    src: 'https://example.test/after.jpg',
  },
]

function Gallery({
  images = photos,
  initial = null,
}: {
  images?: LightboxImage[]
  initial?: string | null
}) {
  const [openImageId, setOpenImageId] = useState<string | null>(initial)

  return (
    <>
      <Button onClick={() => setOpenImageId(images[2].id)}>Open photos</Button>
      <Lightbox
        images={images}
        label="Fotos do quarto"
        onOpenChange={setOpenImageId}
        openImageId={openImageId}
      />
    </>
  )
}

function Compare({ layout }: { layout?: LightboxCompareLayout }) {
  const [open, setOpen] = useState(true)

  return (
    <Lightbox
      afterImageId="after"
      beforeImageId="before"
      images={inspection}
      label="Vistoria da parede"
      layout={layout}
      mode="compare"
      onOpenChange={setOpen}
      open={open}
    />
  )
}

describe('Lightbox', () => {
  it('renders nothing while no image is open', () => {
    render(
      <Lightbox
        images={photos}
        label="Fotos do quarto"
        onOpenChange={vi.fn()}
        openImageId={null}
      />,
    )

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('renders nothing for an id that is not among the images', () => {
    render(
      <Lightbox
        images={photos}
        label="Fotos do quarto"
        onOpenChange={vi.fn()}
        openImageId="gone"
      />,
    )

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows the open image in a dialog named by label and described by the caption', () => {
    render(
      <Lightbox
        images={photos}
        label="Fotos do quarto"
        onOpenChange={vi.fn()}
        openImageId="photo-1"
      />,
    )

    const dialog = screen.getByRole('dialog', {
      name: 'Fotos do quarto',
    })
    expect(dialog).toHaveAccessibleDescription('Vista da varanda')
    expect(
      within(dialog).getByRole('img', { name: 'Quarto 1' }),
    ).toHaveAttribute('src', 'https://example.test/photo-1.jpg')
  })

  it('reads the counter as "3 of 8"', () => {
    render(<Gallery initial="photo-3" />)

    expect(screen.getByRole('status')).toHaveTextContent('3 of 8')
  })

  it('reads the counter in the language of the labels', () => {
    render(
      <TuryMessagesProvider messages={componentMessagesPtBr}>
        <Gallery initial="photo-3" />
      </TuryMessagesProvider>,
    )

    expect(screen.getByRole('status')).toHaveTextContent('3 de 8')
    expect(
      screen.getByRole('button', { name: 'Próxima imagem' }),
    ).toBeInTheDocument()
  })

  it('moves with the arrow keys and wraps past either end', async () => {
    render(<Gallery initial="photo-1" />)

    await userEvent.keyboard('{ArrowRight}')
    expect(screen.getByRole('img', { name: 'Quarto 2' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('2 of 8')

    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
    expect(screen.getByRole('img', { name: 'Quarto 8' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('8 of 8')
  })

  it('moves with the previous and next buttons, reporting the next id', async () => {
    const onOpenChange = vi.fn()
    render(
      <Lightbox
        images={photos}
        label="Fotos do quarto"
        onOpenChange={onOpenChange}
        openImageId="photo-4"
      />,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Next image' }))
    expect(onOpenChange).toHaveBeenLastCalledWith('photo-5')

    await userEvent.click(
      screen.getByRole('button', { name: 'Previous image' }),
    )
    expect(onOpenChange).toHaveBeenLastCalledWith('photo-3')
  })

  it('draws no arrows and no counter for a single image', () => {
    render(
      <Lightbox
        images={[photos[0]]}
        label="Foto"
        onOpenChange={vi.fn()}
        openImageId="photo-1"
      />,
    )

    expect(
      screen.queryByRole('button', { name: 'Next image' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('reports null when Escape closes it', async () => {
    const onOpenChange = vi.fn()
    render(
      <Lightbox
        images={photos}
        label="Fotos do quarto"
        onOpenChange={onOpenChange}
        openImageId="photo-2"
      />,
    )

    await userEvent.keyboard('{Escape}')

    expect(onOpenChange).toHaveBeenCalledWith(null)
  })

  it('reports null from the close button', async () => {
    const onOpenChange = vi.fn()
    render(
      <Lightbox
        images={photos}
        label="Fotos do quarto"
        onOpenChange={onOpenChange}
        openImageId="photo-2"
      />,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Close' }))

    expect(onOpenChange).toHaveBeenCalledWith(null)
  })

  it('focuses the close button on open and returns focus to the opener on close', async () => {
    render(<Gallery />)
    const opener = screen.getByRole('button', { name: 'Open photos' })

    await userEvent.click(opener)
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus(),
    )

    await userEvent.keyboard('{Escape}')

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
    await waitFor(() => expect(opener).toHaveFocus())
  })

  it('keeps the focus inside while it is open', async () => {
    render(<Gallery />)

    await userEvent.click(screen.getByRole('button', { name: 'Open photos' }))
    const dialog = await screen.findByRole('dialog')

    for (let step = 0; step < 8; step += 1) {
      await userEvent.tab()
      await waitFor(() =>
        expect(dialog).toContainElement(document.activeElement as HTMLElement),
      )
    }
  })

  it('zooms with the buttons and the keys, blocking each end with a reason', async () => {
    render(<Gallery initial="photo-1" />)
    // Gaining or losing a reason mounts the button again, so each assertion
    // queries it afresh.
    const zoomOut = () => screen.getByRole('button', { name: 'Zoom out' })
    const zoomIn = () => screen.getByRole('button', { name: 'Zoom in' })
    const level = () => screen.getByTestId('lightbox-zoom-level')

    expect(level()).toHaveTextContent('100%')
    expect(zoomOut()).toHaveAttribute('aria-disabled', 'true')
    expect(zoomOut()).toHaveAccessibleDescription('Already at actual size')

    await userEvent.click(zoomIn())
    expect(level()).toHaveTextContent('150%')
    expect(zoomOut()).not.toHaveAttribute('aria-disabled')
    expect(
      screen.getByRole('img', { name: 'Quarto 1' }).style.transform,
    ).toContain('scale(1.5)')

    await userEvent.keyboard('+++++')
    expect(level()).toHaveTextContent('400%')
    expect(zoomIn()).toHaveAttribute('aria-disabled', 'true')
    expect(zoomIn()).toHaveAccessibleDescription('Already at the maximum zoom')

    await userEvent.click(zoomOut())
    expect(level()).toHaveTextContent('350%')

    await userEvent.keyboard('-')
    expect(level()).toHaveTextContent('300%')

    await userEvent.keyboard('0')
    expect(level()).toHaveTextContent('100%')
  })

  it('toggles 200% on double-click and starts the next image fitted', async () => {
    render(<Gallery initial="photo-1" />)
    const level = screen.getByTestId('lightbox-zoom-level')

    await userEvent.dblClick(screen.getByRole('img', { name: 'Quarto 1' }))
    expect(level).toHaveTextContent('200%')

    await userEvent.keyboard('{ArrowRight}')
    expect(level).toHaveTextContent('100%')

    await userEvent.dblClick(screen.getByRole('img', { name: 'Quarto 2' }))
    await userEvent.dblClick(screen.getByRole('img', { name: 'Quarto 2' }))
    expect(level).toHaveTextContent('100%')
  })

  it('preloads the images on either side of the open one', () => {
    render(<Gallery initial="photo-1" />)

    const preloaded = [
      ...document.head.querySelectorAll('link[rel="preload"][as="image"]'),
    ].map((link) => link.getAttribute('href'))

    expect(preloaded).toEqual(
      expect.arrayContaining([
        'https://example.test/photo-2.jpg',
        'https://example.test/photo-8.jpg',
      ]),
    )
  })

  it('publishes its mode on the popup', () => {
    render(<Gallery initial="photo-1" />)

    expect(screen.getByTestId('lightbox-popup')).toHaveAttribute(
      'data-mode',
      'gallery',
    )
    expect(screen.getByTestId('lightbox-popup')).not.toHaveAttribute(
      'data-layout',
    )
  })
})

describe('Lightbox compare', () => {
  it('stacks before and after behind a divider named and valued as a slider', () => {
    render(<Compare />)

    const dialog = screen.getByRole('dialog', {
      name: 'Vistoria da parede',
    })
    expect(dialog).toHaveAttribute('data-mode', 'compare')
    expect(dialog).toHaveAttribute('data-layout', 'slider')
    expect(
      within(dialog).getByRole('img', { name: 'Parede antes do reparo' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('img', { name: 'Parede depois do reparo' }),
    ).toBeInTheDocument()
    expect(within(dialog).getByText('Before')).toBeInTheDocument()
    expect(within(dialog).getByText('After')).toBeInTheDocument()

    const divider = screen.getByRole('slider', { name: 'Comparison divider' })
    expect(divider).toHaveAttribute('aria-valuenow', '50')
    expect(divider).toHaveAttribute('aria-valuetext', '50% before, 50% after')
  })

  it('moves the divider with the keyboard and clips the before photo to it', async () => {
    render(<Compare />)
    const divider = screen.getByRole('slider', { name: 'Comparison divider' })
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus(),
    )

    divider.focus()
    await userEvent.keyboard('{ArrowRight}{ArrowRight}')

    expect(divider).toHaveAttribute('aria-valuenow', '52')
    expect(screen.getByTestId('lightbox-before-layer').style.clipPath).toBe(
      'inset(0 48% 0 0)',
    )

    await userEvent.keyboard('{Home}')
    expect(divider).toHaveAttribute('aria-valuenow', '0')

    await userEvent.keyboard('{End}')
    expect(divider).toHaveAttribute('aria-valuenow', '100')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('lays the photos out side by side with no divider', () => {
    render(<Compare layout="side-by-side" />)

    expect(screen.getByRole('dialog')).toHaveAttribute(
      'data-layout',
      'side-by-side',
    )
    expect(screen.queryByRole('slider')).not.toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: 'Parede antes do reparo' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: 'Parede depois do reparo' }),
    ).toBeInTheDocument()
  })

  it('zooms both photos together', async () => {
    render(<Compare layout="side-by-side" />)

    await userEvent.click(screen.getByRole('button', { name: 'Zoom in' }))

    for (const name of ['Parede antes do reparo', 'Parede depois do reparo']) {
      expect(screen.getByRole('img', { name }).style.transform).toContain(
        'scale(1.5)',
      )
    }
  })

  it('reports false when Escape closes it', async () => {
    const onOpenChange = vi.fn()
    render(
      <Lightbox
        afterImageId="after"
        beforeImageId="before"
        images={inspection}
        label="Vistoria da parede"
        mode="compare"
        onOpenChange={onOpenChange}
        open
      />,
    )

    await userEvent.keyboard('{Escape}')

    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})

describe('Lightbox zoom with the pointer', () => {
  /** jsdom lays nothing out: a 400 × 300 stage at the corner, the image fitted. */
  beforeEach(() => {
    for (const [name, size] of [
      ['clientHeight', 300],
      ['clientWidth', 400],
      ['offsetHeight', 300],
      ['offsetWidth', 400],
    ] as const) {
      vi.spyOn(HTMLElement.prototype, name, 'get').mockReturnValue(size)
    }

    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 400, 300),
    )
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  const stage = () => screen.getByTestId('lightbox-stage')
  const level = () => screen.getByTestId('lightbox-zoom-level').textContent
  const photo = () => screen.getByRole('img', { name: 'Quarto 1' })

  /** jsdom drops what a PointerEvent carries beyond its type, so it is set by hand. */
  function pointer(
    type: 'pointercancel' | 'pointerdown' | 'pointermove' | 'pointerup',
    target: Element,
    properties: {
      button?: number
      clientX?: number
      clientY?: number
      pointerId?: number
      pointerType?: string
    } = {},
  ) {
    const event = new Event(type, { bubbles: true, cancelable: true })

    for (const [name, value] of Object.entries({
      button: 0,
      clientX: 200,
      clientY: 150,
      pointerId: 1,
      pointerType: 'mouse',
      ...properties,
    })) {
      Object.defineProperty(event, name, { value })
    }

    fireEvent(target, event)
  }

  it('zooms with the wheel, in and back out to the fitted image', () => {
    render(<Gallery initial="photo-1" />)

    fireEvent.wheel(photo(), { clientX: 200, clientY: 150, deltaY: -200 })
    expect(level()).toBe('149%')
    expect(stage()).toHaveAttribute('data-zoomed')

    fireEvent.wheel(photo(), { deltaY: 1000 })
    expect(level()).toBe('100%')
    expect(stage()).not.toHaveAttribute('data-zoomed')
  })

  it('keeps the point under the pointer in place while it zooms', () => {
    render(<Gallery initial="photo-1" />)

    fireEvent.doubleClick(photo(), { clientX: 300, clientY: 150 })

    expect(photo().style.transform).toBe('translate3d(-100px, 0px, 0) scale(2)')
  })

  it('drags a zoomed image, never past its own edge', () => {
    render(<Gallery initial="photo-1" />)
    fireEvent.doubleClick(photo(), { clientX: 200, clientY: 150 })

    pointer('pointerdown', stage())
    pointer('pointermove', stage(), { clientX: 250, clientY: 130 })
    expect(photo().style.transform).toBe('translate3d(50px, -20px, 0) scale(2)')
    expect(stage()).toHaveAttribute('data-dragging')

    pointer('pointermove', stage(), { clientX: 2000, clientY: 130 })
    expect(photo().style.transform).toContain('translate3d(200px, -20px, 0)')

    pointer('pointerup', stage())
    expect(stage()).not.toHaveAttribute('data-dragging')

    pointer('pointermove', stage(), { clientX: 0 })
    expect(photo().style.transform).toContain('translate3d(200px, -20px, 0)')
  })

  it.each([
    ['a fitted image', 0, false],
    ['the secondary button', 2, true],
  ])('does not drag with %s', (_name, button, zoomed) => {
    render(<Gallery initial="photo-1" />)

    if (zoomed) {
      fireEvent.doubleClick(photo(), { clientX: 200, clientY: 150 })
    }

    pointer('pointerdown', stage(), { button })
    pointer('pointermove', stage(), { button, clientX: 250 })

    expect(photo().style.transform).toContain('translate3d(0px, 0px, 0)')
    expect(stage()).not.toHaveAttribute('data-dragging')
  })

  it('zooms by as much as two fingers spread, and stops when they lift', () => {
    render(<Gallery initial="photo-1" />)
    const finger = (pointerId: number, clientX: number) => ({
      clientX,
      pointerId,
      pointerType: 'touch',
    })

    pointer('pointerdown', stage(), finger(1, 150))
    pointer('pointerdown', stage(), finger(2, 250))
    pointer('pointermove', stage(), finger(2, 350))
    expect(level()).toBe('200%')
    expect(stage()).toHaveAttribute('data-dragging')

    pointer('pointerup', stage(), finger(2, 350))
    pointer('pointercancel', stage(), finger(1, 150))
    expect(stage()).not.toHaveAttribute('data-dragging')
    expect(level()).toBe('200%')
  })

  it('leaves a double press on an arrow to the arrow', async () => {
    render(<Gallery initial="photo-1" />)

    const next = screen.getByRole('button', { name: 'Next image' })

    pointer('pointerdown', next)
    await userEvent.dblClick(next)

    expect(screen.getByRole('status')).toHaveTextContent('3 of 8')
    expect(level()).toBe('100%')
  })
})

describe('Lightbox keys it leaves alone', () => {
  it('keeps the browser’s own zoom keys for the browser', async () => {
    render(<Gallery initial="photo-1" />)

    await userEvent.keyboard('{Control>}+{/Control}{Meta>}={/Meta}')

    expect(screen.getByTestId('lightbox-zoom-level')).toHaveTextContent('100%')
  })

  it('moves nowhere from a single image', async () => {
    const onOpenChange = vi.fn()

    render(
      <Lightbox
        images={[photos[0]]}
        label="Foto"
        onOpenChange={onOpenChange}
        openImageId="photo-1"
      />,
    )
    await userEvent.keyboard('{ArrowRight}')

    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('compares nothing while one of the two photos is missing', () => {
    render(
      <Lightbox
        afterImageId="gone"
        beforeImageId="before"
        images={inspection}
        label="Vistoria da parede"
        mode="compare"
        onOpenChange={vi.fn()}
        open
      />,
    )

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

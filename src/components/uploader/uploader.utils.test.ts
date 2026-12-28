import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  hasImageBounds,
  outOfBounds,
  readImageDimensions,
  typeList,
  typeName,
} from './uploader.utils'

const anyOfKind = (kind: string) => `any ${kind}`

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('typeName', () => {
  it('names an extension by itself', () => {
    expect(typeName('.pdf', anyOfKind)).toBe('PDF')
  })

  it('names a MIME type by its subtype', () => {
    expect(typeName('image/png', anyOfKind)).toBe('PNG')
    expect(typeName('image/svg+xml', anyOfKind)).toBe('SVG')
    expect(typeName('image/x-icon', anyOfKind)).toBe('ICON')
  })

  it('names an office type the way people call the file', () => {
    expect(
      typeName(
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        anyOfKind,
      ),
    ).toBe('XLSX')
  })

  it('hands a wildcard to the labels', () => {
    expect(typeName('image/*', anyOfKind)).toBe('any image')
  })
})

describe('typeList', () => {
  it('joins the names as alternatives in the reader locale', () => {
    expect(typeList(['image/png', 'image/jpeg', '.pdf'], anyOfKind, 'en')).toBe(
      'PNG, JPEG, or PDF',
    )
    expect(typeList(['image/png', '.pdf'], anyOfKind, 'pt-BR')).toBe(
      'PNG ou PDF',
    )
  })

  it('says a name two entries share once', () => {
    expect(typeList(['image/png', '.png'], anyOfKind, 'en')).toBe('PNG')
  })
})

describe('hasImageBounds', () => {
  it('is false for no bounds or only empty ones', () => {
    expect(hasImageBounds(undefined)).toBe(false)
    expect(
      hasImageBounds({
        maxWidth: undefined,
      }),
    ).toBe(false)
  })

  it('is true once one side is bounded', () => {
    expect(
      hasImageBounds({
        minWidth: 400,
      }),
    ).toBe(true)
  })
})

describe('outOfBounds', () => {
  const bounds = {
    maxHeight: 2000,
    maxWidth: 2000,
    minHeight: 400,
    minWidth: 400,
  }

  it('passes an image inside every bound, edges included', () => {
    expect(
      outOfBounds(
        {
          height: 400,
          width: 2000,
        },
        bounds,
      ),
    ).toBe(false)
  })

  it('refuses an image past any one bound', () => {
    expect(
      outOfBounds(
        {
          height: 399,
          width: 800,
        },
        bounds,
      ),
    ).toBe(true)
    expect(
      outOfBounds(
        {
          height: 800,
          width: 2001,
        },
        bounds,
      ),
    ).toBe(true)
  })
})

describe('readImageDimensions', () => {
  it('reads nothing from a file that is not an image', async () => {
    const decode = vi.fn()

    vi.stubGlobal('createImageBitmap', decode)

    const file = new File(['x'], 'a.pdf', {
      type: 'application/pdf',
    })

    await expect(readImageDimensions(file)).resolves.toBeUndefined()
    expect(decode).not.toHaveBeenCalled()
  })

  it('reads the decoded width and height', async () => {
    const close = vi.fn()

    vi.stubGlobal(
      'createImageBitmap',
      vi.fn(async () => ({
        close,
        height: 300,
        width: 400,
      })),
    )

    const file = new File(['x'], 'a.png', {
      type: 'image/png',
    })

    await expect(readImageDimensions(file)).resolves.toEqual({
      height: 300,
      width: 400,
    })
    expect(close).toHaveBeenCalledOnce()
  })

  it('reads nothing when the browser cannot decode it', async () => {
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn(async () => {
        throw new Error('undecodable')
      }),
    )

    const file = new File(['x'], 'a.png', {
      type: 'image/png',
    })

    await expect(readImageDimensions(file)).resolves.toBeUndefined()
  })
})

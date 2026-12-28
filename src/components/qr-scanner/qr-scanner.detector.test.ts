import { afterEach, describe, expect, it, vi } from 'vitest'

import { createQrScannerDetector } from './qr-scanner.detector'

const ponyfillConstructed = vi.fn()
const prepareZXingModule = vi.fn((_options: unknown) => Promise.resolve({}))
const purgeZXingModule = vi.fn()

vi.mock('barcode-detector/ponyfill', () => ({
  prepareZXingModule: (options: unknown) => prepareZXingModule(options),
  purgeZXingModule: () => purgeZXingModule(),
  BarcodeDetector: class {
    readonly origin = 'ponyfill'

    constructor(options: unknown) {
      ponyfillConstructed(options)
    }

    detect() {
      return Promise.resolve([])
    }
  },
}))

function stubNativeDetector(supportedFormats: string[] | Error) {
  const nativeConstructed = vi.fn()

  vi.stubGlobal(
    'BarcodeDetector',
    class {
      static getSupportedFormats = () =>
        supportedFormats instanceof Error
          ? Promise.reject(supportedFormats)
          : Promise.resolve(supportedFormats)

      readonly origin = 'native'

      constructor(options: unknown) {
        nativeConstructed(options)
      }

      detect() {
        return Promise.resolve([])
      }
    },
  )

  return nativeConstructed
}

type PrepareOptions = {
  fireImmediately?: boolean
  overrides?: {
    locateFile: (path: string, prefix: string) => string
  }
}

function lastPrepareOptions(): PrepareOptions {
  return prepareZXingModule.mock.lastCall?.[0] as PrepareOptions
}

afterEach(() => {
  vi.unstubAllGlobals()
  ponyfillConstructed.mockReset()
  prepareZXingModule.mockReset()
  prepareZXingModule.mockImplementation(() => Promise.resolve({}))
  purgeZXingModule.mockReset()
})

describe('createQrScannerDetector', () => {
  it('uses the native detector when it reads every requested format', async () => {
    const nativeConstructed = stubNativeDetector(['qr_code', 'ean_13'])

    const detector = await createQrScannerDetector(['qr_code', 'ean_13'])

    expect(detector).toHaveProperty('origin', 'native')
    expect(nativeConstructed).toHaveBeenCalledWith({
      formats: ['qr_code', 'ean_13'],
    })
    expect(ponyfillConstructed).not.toHaveBeenCalled()
  })

  it('falls back to the ponyfill when the native one misses a format', async () => {
    const nativeConstructed = stubNativeDetector(['qr_code'])

    const detector = await createQrScannerDetector(['qr_code', 'code_128'])

    expect(detector).toHaveProperty('origin', 'ponyfill')
    expect(nativeConstructed).not.toHaveBeenCalled()
    expect(ponyfillConstructed).toHaveBeenCalledWith({
      formats: ['qr_code', 'code_128'],
    })
  })

  it('falls back to the ponyfill when the browser has no detector', async () => {
    vi.stubGlobal('BarcodeDetector', undefined)

    const detector = await createQrScannerDetector(['qr_code'])

    expect(detector).toHaveProperty('origin', 'ponyfill')
  })

  it('resolves the real ponyfill module the fallback imports', async () => {
    const ponyfill = await vi.importActual<
      typeof import('barcode-detector/ponyfill')
    >('barcode-detector/ponyfill')

    expect(ponyfill.BarcodeDetector).toBeTypeOf('function')
  })

  it('falls back to the ponyfill when the native one cannot list formats', async () => {
    stubNativeDetector(new Error('unsupported'))

    const detector = await createQrScannerDetector(['qr_code'])

    expect(detector).toHaveProperty('origin', 'ponyfill')
  })
})

describe('createQrScannerDetector wasm serving', () => {
  it('compiles the ZXing module from the CDN default before handing the ponyfill back', async () => {
    vi.stubGlobal('BarcodeDetector', undefined)

    await createQrScannerDetector(['qr_code'])

    expect(prepareZXingModule).toHaveBeenCalledWith({
      fireImmediately: true,
    })
    expect(lastPrepareOptions().overrides).toBeUndefined()
  })

  it('points the .wasm fetch at wasmUrl and leaves other files on their prefix', async () => {
    vi.stubGlobal('BarcodeDetector', undefined)

    await createQrScannerDetector(['qr_code'], '/static/zxing_reader.wasm')

    const options = lastPrepareOptions()

    expect(options.fireImmediately).toBe(true)
    expect(
      options.overrides?.locateFile('zxing_reader.wasm', 'https://cdn/'),
    ).toBe('/static/zxing_reader.wasm')
    expect(options.overrides?.locateFile('zxing_reader.js', '/lib/')).toBe(
      '/lib/zxing_reader.js',
    )
  })

  it('hands ZXing the same overrides for the same wasmUrl, so it keeps the compiled module', async () => {
    vi.stubGlobal('BarcodeDetector', undefined)

    await createQrScannerDetector(['qr_code'], '/same.wasm')
    const first = lastPrepareOptions().overrides
    await createQrScannerDetector(['ean_13'], '/same.wasm')
    const second = lastPrepareOptions().overrides
    await createQrScannerDetector(['qr_code'], '/other.wasm')
    const third = lastPrepareOptions().overrides

    expect(second).toBe(first)
    expect(third).not.toBe(first)
  })

  it('rejects and purges the module when the .wasm cannot be loaded', async () => {
    vi.stubGlobal('BarcodeDetector', undefined)
    prepareZXingModule.mockImplementation(() =>
      Promise.reject(new Error('404')),
    )

    await expect(
      createQrScannerDetector(['qr_code'], '/missing.wasm'),
    ).rejects.toThrow('404')
    expect(purgeZXingModule).toHaveBeenCalledTimes(1)
    expect(ponyfillConstructed).not.toHaveBeenCalled()
  })

  it('never touches the ZXing module when the native detector covers the formats', async () => {
    stubNativeDetector(['qr_code'])

    await createQrScannerDetector(['qr_code'], '/static/zxing_reader.wasm')

    expect(prepareZXingModule).not.toHaveBeenCalled()
  })
})

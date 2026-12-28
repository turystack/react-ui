import type { QrScannerFormat } from './qr-scanner.types'

export type QrScannerDetection = {
  rawValue: string
}

export type QrScannerDetector = {
  detect: (source: HTMLVideoElement) => Promise<QrScannerDetection[]>
}

type QrScannerDetectorConstructor = {
  new (options: { formats: QrScannerFormat[] }): QrScannerDetector
  getSupportedFormats: () => Promise<readonly string[]>
}

function nativeDetectorConstructor(): QrScannerDetectorConstructor | null {
  const candidate = (
    globalThis as {
      BarcodeDetector?: QrScannerDetectorConstructor
    }
  ).BarcodeDetector

  return typeof candidate === 'function' ? candidate : null
}

async function nativeDetector(
  formats: QrScannerFormat[],
): Promise<QrScannerDetector | null> {
  const NativeDetector = nativeDetectorConstructor()

  if (!NativeDetector) {
    return null
  }

  try {
    const supportedFormats = await NativeDetector.getSupportedFormats()
    const coversEveryFormat = formats.every((format) =>
      supportedFormats.includes(format),
    )

    return coversEveryFormat
      ? new NativeDetector({
          formats,
        })
      : null
  } catch {
    return null
  }
}

type ZXingModuleOverrides = {
  locateFile: (path: string, prefix: string) => string
}

/**
 * One overrides object per `.wasm` URL. ZXing compares overrides by identity
 * and drops its compiled module when they change, so handing it the same
 * object again keeps the module it already downloaded.
 */
const overridesByWasmUrl = new Map<string, ZXingModuleOverrides>()

function overridesFor(wasmUrl: string): ZXingModuleOverrides {
  const known = overridesByWasmUrl.get(wasmUrl)

  if (known) {
    return known
  }

  const overrides: ZXingModuleOverrides = {
    locateFile: (path, prefix) =>
      path.endsWith('.wasm') ? wasmUrl : prefix + path,
  }

  overridesByWasmUrl.set(wasmUrl, overrides)

  return overrides
}

/**
 * The browser's own `BarcodeDetector` when it reads every requested format;
 * otherwise the ZXing-based ponyfill, imported only now so a page that never
 * scans never downloads it.
 *
 * The ponyfill's `.wasm` comes from `wasmUrl` when given, else from the
 * jsDelivr CDN. It is fetched and compiled here, before the detector is
 * handed back, so a URL that does not answer rejects this promise (the
 * scanner then reports `unsupported`) instead of failing every frame.
 */
async function createQrScannerDetector(
  formats: QrScannerFormat[],
  wasmUrl?: string,
): Promise<QrScannerDetector> {
  const detector = await nativeDetector(formats)

  if (detector) {
    return detector
  }

  const { BarcodeDetector, prepareZXingModule, purgeZXingModule } =
    await import('barcode-detector/ponyfill')

  try {
    await prepareZXingModule({
      fireImmediately: true,
      ...(wasmUrl === undefined
        ? {}
        : {
            overrides: overridesFor(wasmUrl),
          }),
    })
  } catch (error) {
    // A failed download stays cached by ZXing; drop it so a retry fetches again.
    purgeZXingModule()
    throw error
  }

  return new BarcodeDetector({
    formats,
  })
}

export { createQrScannerDetector }

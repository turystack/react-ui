/**
 * QrScanner
 *
 * Reads a QR code or a barcode — a ticket at the door, a voucher at the
 * counter, a product's EAN — through the device camera, and hands the decoded
 * text to the caller. A manual entry field takes the same code typed by hand
 * or sent by a USB scanner that types it like a keyboard.
 *
 * Behavior:
 * - `source` picks how codes come in: `camera` (the viewfinder only), `manual`
 *   (the field only, the camera is never asked for) or `both` (default): the
 *   viewfinder with the field under it
 * - The camera opens on mount with `getUserMedia`, `facing` choosing the back
 *   (`environment`, default) or the front (`user`, mirrored) camera; changing
 *   `facing` reopens it. Every track is stopped on unmount, and a stream that
 *   arrives after unmount is stopped as it lands
 * - Decoding uses the browser's own `BarcodeDetector` when it reads every
 *   requested format (Chrome on Android and macOS). Elsewhere (Safari,
 *   Firefox, Chrome on Windows) the `barcode-detector` ponyfill — ZXing
 *   compiled to WebAssembly — is imported lazily on first use, so a page that
 *   never scans never downloads it
 * - `formats` lists what to read; default `['qr_code']`. Fewer formats decode
 *   faster and misread less
 * - `onScan` fires with the decoded text. The same value read again within
 *   two seconds is ignored, so a code held in front of the lens fires once
 * - `paused` stops decoding but keeps the camera live, so resuming is
 *   instant: set it after a read while the caller checks the code, clear it
 *   to read the next one. The manual field turns read-only meanwhile, so
 *   focus stays on it for the next keyboard-scanner read
 * - When the camera cannot be used the viewfinder says why, from the
 *   `qrScanner` labels: refused (`denied`), no camera (`noCamera`), not
 *   HTTPS (`insecure`), browser cannot (`unsupported`) or the camera failed to
 *   start (`failed`), with a retry for `denied` and `failed`. `onUnavailable`
 *   reports the same reason. With `source="both"` the manual field stays,
 *   so the task can still be finished
 * - Manual entry: Enter or the submit button sends the trimmed text to
 *   `onScan` and clears the field; an empty field sends nothing. A typed
 *   value is never de-duplicated — typing it again is intentional
 * - A flashlight toggle appears over the viewfinder only when the camera
 *   track reports `torch` among its capabilities
 * - `label` is required and names the scanner as a group; a polite status
 *   line announces starting, scanning, paused or why the camera is off. The
 *   video itself is hidden from assistive technology
 * - The viewfinder frame pulses while reading; reduced motion stills it
 * - Root carries `data-status` (starting/scanning/paused/unavailable/manual),
 *   `data-reason` when unavailable, `data-source` and `data-facing`
 *
 * Implementation:
 * - `qr-scanner.detector.ts`: native detector when it covers the formats,
 *   else the ponyfill from `barcode-detector/ponyfill` by dynamic import
 * - Decoding runs on a timer (every 150ms), one `detect()` in flight at a time,
 *   only while the video has a frame and `paused` is false
 * - The ponyfill loads its `.wasm` binary (`zxing_reader.wasm`, ~950 KB) from
 *   the jsDelivr CDN by default. To serve it yourself — a CSP that blocks
 *   jsDelivr, offline use, no third-party request — pass `wasmUrl`:
 *   copy `zxing-wasm/dist/reader/zxing_reader.wasm` into the app's public
 *   files and point `wasmUrl` at it. The file must come from the exact
 *   `zxing-wasm` version `barcode-detector` pins (3.1.6 for
 *   barcode-detector 3.2.3); a binary from another version fails to load.
 *   In a Vite app, `import wasmUrl from
 *   'zxing-wasm/reader/zxing_reader.wasm?url'` emits and hashes it for you
 *   (add `zxing-wasm` at that version as a dependency first)
 * - The `.wasm` is fetched and compiled before the first decode; a
 *   `wasmUrl` that does not answer leaves the scanner `unavailable` with
 *   reason `unsupported` (retry fetches again). The compiled module is
 *   shared by every scanner on the page, so give them all the same
 *   `wasmUrl`; once one is set, a scanner without it keeps using it
 * - A library-bundled default was ruled out: Vite library mode inlines a
 *   `.wasm` as a ~1.3 MB base64 string (a CSP without `data:` blocks it), and
 *   an emitted file found through `new URL(…, import.meta.url)` breaks when
 *   the consuming app's Vite pre-bundles this package
 * - <QrScanner label="Scan the ticket" onScan={checkIn} paused={checking} />
 * - <QrScanner formats={['ean_13', 'code_128']} label="Scan the product"
 *     onScan={addItem} />
 * - <QrScanner label="Voucher code" onScan={redeem} source="manual" />
 *
 * Dependencies: barcode-detector (lazy, only without a native detector),
 * Input, Button, Toggle, @turystack/react-icons, @turystack/react-i18n
 */

export type QrScannerFormat =
  | 'qr_code'
  | 'micro_qr_code'
  | 'data_matrix'
  | 'aztec'
  | 'pdf417'
  | 'ean_13'
  | 'ean_8'
  | 'upc_a'
  | 'upc_e'
  | 'code_128'
  | 'code_39'
  | 'code_93'
  | 'codabar'
  | 'itf'

export type QrScannerFacing = 'environment' | 'user'

/**
 * - `camera` — the viewfinder only
 * - `manual` — the text field only; the camera is never asked for
 * - `both`   — the viewfinder with the text field under it (the default)
 */
export type QrScannerSource = 'camera' | 'manual' | 'both'

export type QrScannerUnavailableReason =
  | 'denied'
  | 'noCamera'
  | 'insecure'
  | 'unsupported'
  | 'failed'

export type QrScannerStatus =
  | 'starting'
  | 'scanning'
  | 'paused'
  | 'unavailable'
  | 'manual'

export type QrScannerProps = {
  label: string // names the scanner — what reading a code does (required)
  onScan: (value: string) => void // fires with the decoded or typed text
  formats?: QrScannerFormat[] // what the camera reads; default ['qr_code']
  paused?: boolean // stops decoding, keeps the camera live
  facing?: QrScannerFacing // back or front camera; default environment
  source?: QrScannerSource // camera, manual field or both; default both
  onUnavailable?: (reason: QrScannerUnavailableReason) => void // fires when the camera cannot be used
  wasmUrl?: string // where the ZXing .wasm is served; default jsDelivr CDN
}

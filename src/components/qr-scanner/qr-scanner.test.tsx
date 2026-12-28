import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { QrScanner } from './qr-scanner'

type FakeTrack = {
  stop: ReturnType<typeof vi.fn>
  getCapabilities: () => {
    torch?: boolean
  }
  applyConstraints: ReturnType<typeof vi.fn>
}

function fakeStream({ torch = false } = {}) {
  const track: FakeTrack = {
    applyConstraints: vi.fn(() => Promise.resolve()),
    getCapabilities: () => ({
      torch,
    }),
    stop: vi.fn(),
  }

  return {
    stream: {
      getTracks: () => [track],
      getVideoTracks: () => [track],
    } as unknown as MediaStream,
    track,
  }
}

function cameraError(name: string) {
  return Object.assign(new Error(name), {
    name,
  })
}

const getUserMedia = vi.fn()
const detect = vi.fn()
const prepareZXingModule = vi.fn((_options: unknown) => Promise.resolve({}))

vi.mock('barcode-detector/ponyfill', () => ({
  BarcodeDetector: class {
    detect = detect
  },
  prepareZXingModule: (options: unknown) => prepareZXingModule(options),
  purgeZXingModule: vi.fn(),
}))

class FakeBarcodeDetector {
  static getSupportedFormats = () =>
    Promise.resolve(['qr_code', 'ean_13', 'code_128'])

  detect = detect
}

function stubCamera(secure = true) {
  vi.stubGlobal('isSecureContext', secure)
  Object.defineProperty(window.navigator, 'mediaDevices', {
    configurable: true,
    value: {
      getUserMedia,
    },
  })
}

beforeEach(() => {
  stubCamera()
  vi.stubGlobal('BarcodeDetector', FakeBarcodeDetector)
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() =>
    Promise.resolve(),
  )
  vi.spyOn(HTMLMediaElement.prototype, 'readyState', 'get').mockReturnValue(4)
  detect.mockResolvedValue([])
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  getUserMedia.mockReset()
  detect.mockReset()
  prepareZXingModule.mockClear()
  Object.defineProperty(window.navigator, 'mediaDevices', {
    configurable: true,
    value: undefined,
  })
})

describe('QrScanner accessibility', () => {
  it('is a group named by its label, with the video hidden and a status line', async () => {
    getUserMedia.mockResolvedValue(fakeStream().stream)
    render(<QrScanner label="Scan the ticket" onScan={vi.fn()} />)

    expect(
      screen.getByRole('group', {
        name: 'Scan the ticket',
      }),
    ).toBe(screen.getByTestId('qr-scanner'))
    expect(screen.getByTestId('qr-scanner-feed')).toHaveAttribute(
      'aria-hidden',
      'true',
    )
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Point the camera at a code',
    )
    expect(
      screen.getByRole('textbox', {
        name: 'Type or scan a code',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: 'Use code',
      }),
    ).toBeInTheDocument()
  })

  it('announces that the camera is starting before the stream arrives', () => {
    getUserMedia.mockReturnValue(new Promise(() => undefined))
    render(<QrScanner label="Scan" onScan={vi.fn()} />)

    expect(screen.getByRole('status')).toHaveTextContent('Starting the camera…')
    expect(screen.getByTestId('qr-scanner')).toHaveAttribute(
      'data-status',
      'starting',
    )
  })
})

describe('QrScanner camera', () => {
  it('asks for the back camera by default, without audio', async () => {
    getUserMedia.mockResolvedValue(fakeStream().stream)
    render(<QrScanner label="Scan" onScan={vi.fn()} />)

    await waitFor(() =>
      expect(screen.getByTestId('qr-scanner')).toHaveAttribute(
        'data-status',
        'scanning',
      ),
    )
    expect(getUserMedia).toHaveBeenCalledWith({
      audio: false,
      video: {
        facingMode: {
          ideal: 'environment',
        },
      },
    })
    expect(screen.getByTestId('qr-scanner')).toHaveAttribute(
      'data-facing',
      'environment',
    )
  })

  it('reopens the camera when facing changes, stopping the old stream', async () => {
    const first = fakeStream()
    const second = fakeStream()
    getUserMedia
      .mockResolvedValueOnce(first.stream)
      .mockResolvedValueOnce(second.stream)

    const { rerender } = render(<QrScanner label="Scan" onScan={vi.fn()} />)
    await waitFor(() => expect(getUserMedia).toHaveBeenCalledTimes(1))
    await waitFor(() =>
      expect(screen.getByTestId('qr-scanner')).toHaveAttribute(
        'data-status',
        'scanning',
      ),
    )

    rerender(<QrScanner facing="user" label="Scan" onScan={vi.fn()} />)

    await waitFor(() => expect(getUserMedia).toHaveBeenCalledTimes(2))
    expect(first.track.stop).toHaveBeenCalled()
    expect(getUserMedia).toHaveBeenLastCalledWith({
      audio: false,
      video: {
        facingMode: {
          ideal: 'user',
        },
      },
    })
  })

  it('stops every track on unmount', async () => {
    const { stream, track } = fakeStream()
    getUserMedia.mockResolvedValue(stream)

    const { unmount } = render(<QrScanner label="Scan" onScan={vi.fn()} />)
    await waitFor(() =>
      expect(screen.getByTestId('qr-scanner')).toHaveAttribute(
        'data-status',
        'scanning',
      ),
    )

    unmount()

    expect(track.stop).toHaveBeenCalledTimes(1)
  })

  it('stops a stream that arrives after unmount', async () => {
    const { stream, track } = fakeStream()
    let grant: (value: MediaStream) => void = () => undefined
    getUserMedia.mockReturnValue(
      new Promise<MediaStream>((resolve) => {
        grant = resolve
      }),
    )

    const { unmount } = render(<QrScanner label="Scan" onScan={vi.fn()} />)
    unmount()

    await act(async () => {
      grant(stream)
    })

    expect(track.stop).toHaveBeenCalledTimes(1)
  })

  it('never asks for the camera with source="manual"', () => {
    render(<QrScanner label="Voucher" onScan={vi.fn()} source="manual" />)

    expect(getUserMedia).not.toHaveBeenCalled()
    expect(screen.queryByTestId('qr-scanner-viewport')).not.toBeInTheDocument()
    expect(screen.getByTestId('qr-scanner')).toHaveAttribute(
      'data-status',
      'manual',
    )
    expect(
      screen.getByRole('textbox', {
        name: 'Type or scan a code',
      }),
    ).toBeInTheDocument()
  })

  it('shows no manual field with source="camera"', async () => {
    getUserMedia.mockResolvedValue(fakeStream().stream)
    render(<QrScanner label="Scan" onScan={vi.fn()} source="camera" />)

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    await waitFor(() => expect(getUserMedia).toHaveBeenCalled())
  })
})

describe('QrScanner unavailable camera', () => {
  it('says the camera was refused, reports it and offers a retry that asks again', async () => {
    const onUnavailable = vi.fn()
    getUserMedia
      .mockRejectedValueOnce(cameraError('NotAllowedError'))
      .mockResolvedValueOnce(fakeStream().stream)

    render(
      <QrScanner label="Scan" onScan={vi.fn()} onUnavailable={onUnavailable} />,
    )

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Camera access was denied. Allow it in the browser settings to scan.',
    )
    await waitFor(() => expect(onUnavailable).toHaveBeenCalledWith('denied'))
    expect(screen.getByTestId('qr-scanner')).toHaveAttribute(
      'data-reason',
      'denied',
    )
    expect(
      screen.getByRole('textbox', {
        name: 'Type or scan a code',
      }),
    ).toBeInTheDocument()

    await userEvent.click(
      screen.getByRole('button', {
        name: 'Try again',
      }),
    )

    await waitFor(() => expect(getUserMedia).toHaveBeenCalledTimes(2))
    await waitFor(() =>
      expect(screen.getByTestId('qr-scanner')).toHaveAttribute(
        'data-status',
        'scanning',
      ),
    )
  })

  it('says there is no camera, with no retry', async () => {
    const onUnavailable = vi.fn()
    getUserMedia.mockRejectedValue(cameraError('NotFoundError'))

    render(
      <QrScanner label="Scan" onScan={vi.fn()} onUnavailable={onUnavailable} />,
    )

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        'No camera was found on this device.',
      ),
    )
    expect(onUnavailable).toHaveBeenCalledWith('noCamera')
    expect(
      screen.queryByRole('button', {
        name: 'Try again',
      }),
    ).not.toBeInTheDocument()
  })

  it('says the camera failed to start, with a retry', async () => {
    getUserMedia.mockRejectedValue(cameraError('NotReadableError'))
    render(<QrScanner label="Scan" onScan={vi.fn()} />)

    await waitFor(() =>
      expect(screen.getByTestId('qr-scanner')).toHaveAttribute(
        'data-reason',
        'failed',
      ),
    )
    expect(
      screen.getByRole('button', {
        name: 'Try again',
      }),
    ).toBeInTheDocument()
  })

  it('does not ask for the camera on an insecure page', async () => {
    const onUnavailable = vi.fn()
    stubCamera(false)

    render(
      <QrScanner label="Scan" onScan={vi.fn()} onUnavailable={onUnavailable} />,
    )

    expect(screen.getByRole('status')).toHaveTextContent(
      'The camera only works on a secure (HTTPS) page.',
    )
    expect(getUserMedia).not.toHaveBeenCalled()
    await waitFor(() => expect(onUnavailable).toHaveBeenCalledWith('insecure'))
  })

  it('says the browser cannot when it has no camera API', () => {
    Object.defineProperty(window.navigator, 'mediaDevices', {
      configurable: true,
      value: undefined,
    })

    render(<QrScanner label="Scan" onScan={vi.fn()} />)

    expect(screen.getByRole('status')).toHaveTextContent(
      'This browser cannot scan codes with the camera.',
    )
  })
})

describe('QrScanner decoding', () => {
  it('delivers the decoded value', async () => {
    const onScan = vi.fn()
    getUserMedia.mockResolvedValue(fakeStream().stream)
    detect.mockResolvedValue([
      {
        rawValue: 'TICKET-4821',
      },
    ])

    render(<QrScanner label="Scan" onScan={onScan} />)

    await waitFor(() => expect(onScan).toHaveBeenCalledWith('TICKET-4821'))
  })

  it('fires once for a code held in front of the lens', async () => {
    const onScan = vi.fn()
    getUserMedia.mockResolvedValue(fakeStream().stream)
    detect.mockResolvedValue([
      {
        rawValue: 'TICKET-4821',
      },
    ])

    render(<QrScanner label="Scan" onScan={onScan} />)

    await waitFor(() => expect(detect.mock.calls.length).toBeGreaterThan(3), {
      timeout: 2000,
    })
    expect(onScan).toHaveBeenCalledTimes(1)
    expect(onScan).toHaveBeenCalledWith('TICKET-4821')
  })

  it('fires again for a different code', async () => {
    const onScan = vi.fn()
    getUserMedia.mockResolvedValue(fakeStream().stream)
    detect
      .mockResolvedValueOnce([
        {
          rawValue: 'A',
        },
      ])
      .mockResolvedValue([
        {
          rawValue: 'B',
        },
      ])

    render(<QrScanner label="Scan" onScan={onScan} />)

    await waitFor(() => expect(onScan).toHaveBeenCalledTimes(2))
    expect(onScan.mock.calls).toEqual([['A'], ['B']])
  })

  it('does not decode while paused, keeps the camera, and resumes', async () => {
    const onScan = vi.fn()
    const { stream, track } = fakeStream()
    getUserMedia.mockResolvedValue(stream)
    detect.mockResolvedValue([
      {
        rawValue: 'TICKET-4821',
      },
    ])

    const { rerender } = render(
      <QrScanner label="Scan" onScan={onScan} paused />,
    )

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('Scanning paused'),
    )
    expect(screen.getByTestId('qr-scanner')).toHaveAttribute(
      'data-status',
      'paused',
    )

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 400))
    })

    expect(detect).not.toHaveBeenCalled()
    expect(onScan).not.toHaveBeenCalled()
    expect(track.stop).not.toHaveBeenCalled()

    rerender(<QrScanner label="Scan" onScan={onScan} paused={false} />)

    await waitFor(() => expect(onScan).toHaveBeenCalledWith('TICKET-4821'))
    expect(getUserMedia).toHaveBeenCalledTimes(1)
  })

  it('reads nothing while the video has no frame yet', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'readyState', 'get').mockReturnValue(0)
    getUserMedia.mockResolvedValue(fakeStream().stream)
    detect.mockResolvedValue([
      {
        rawValue: 'TICKET-4821',
      },
    ])

    render(<QrScanner label="Scan" onScan={vi.fn()} />)

    await waitFor(() =>
      expect(screen.getByTestId('qr-scanner')).toHaveAttribute(
        'data-status',
        'scanning',
      ),
    )
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 400))
    })

    expect(detect).not.toHaveBeenCalled()
  })
})

describe('QrScanner manual entry', () => {
  it('sends the trimmed text on Enter and clears the field', async () => {
    const onScan = vi.fn()
    render(<QrScanner label="Voucher" onScan={onScan} source="manual" />)

    const field = screen.getByRole('textbox', {
      name: 'Type or scan a code',
    })
    await userEvent.type(field, '  VOUCHER-77  {Enter}')

    expect(onScan).toHaveBeenCalledWith('VOUCHER-77')
    expect(field).toHaveValue('')
  })

  it('sends the text from the submit button', async () => {
    const onScan = vi.fn()
    render(<QrScanner label="Voucher" onScan={onScan} source="manual" />)

    await userEvent.type(
      screen.getByRole('textbox', {
        name: 'Type or scan a code',
      }),
      '7891234567895',
    )
    await userEvent.click(
      screen.getByRole('button', {
        name: 'Use code',
      }),
    )

    expect(onScan).toHaveBeenCalledWith('7891234567895')
  })

  it('takes a keyboard scanner read twice in a row', async () => {
    const onScan = vi.fn()
    render(<QrScanner label="Voucher" onScan={onScan} source="manual" />)

    const field = screen.getByRole('textbox', {
      name: 'Type or scan a code',
    })
    await userEvent.type(field, 'SKU-1{Enter}')
    await userEvent.type(field, 'SKU-1{Enter}')

    expect(onScan).toHaveBeenCalledTimes(2)
  })

  it('sends nothing for an empty field', async () => {
    const onScan = vi.fn()
    render(<QrScanner label="Voucher" onScan={onScan} source="manual" />)

    await userEvent.type(
      screen.getByRole('textbox', {
        name: 'Type or scan a code',
      }),
      '   {Enter}',
    )

    expect(onScan).not.toHaveBeenCalled()
  })

  it('turns read-only and blocks submit while paused', async () => {
    const onScan = vi.fn()
    render(<QrScanner label="Voucher" onScan={onScan} paused source="manual" />)

    const field = screen.getByRole('textbox', {
      name: 'Type or scan a code',
    })
    expect(field).toHaveAttribute('readonly')
    expect(
      screen.getByRole('button', {
        name: 'Use code',
      }),
    ).toBeDisabled()

    await userEvent.type(field, 'SKU-1{Enter}')

    expect(onScan).not.toHaveBeenCalled()
  })
})

describe('QrScanner flashlight', () => {
  it('offers a flashlight toggle only when the track supports it', async () => {
    const { stream, track } = fakeStream({
      torch: true,
    })
    getUserMedia.mockResolvedValue(stream)
    render(<QrScanner label="Scan" onScan={vi.fn()} />)

    const toggle = await screen.findByRole('button', {
      name: 'Flashlight',
    })
    expect(toggle).toHaveAttribute('aria-pressed', 'false')

    await userEvent.click(toggle)

    expect(track.applyConstraints).toHaveBeenCalledWith({
      advanced: [
        {
          torch: true,
        },
      ],
    })
    await waitFor(() => expect(toggle).toHaveAttribute('aria-pressed', 'true'))
  })

  it('has no flashlight toggle when the track lacks torch', async () => {
    getUserMedia.mockResolvedValue(fakeStream().stream)
    render(<QrScanner label="Scan" onScan={vi.fn()} />)

    await waitFor(() =>
      expect(screen.getByTestId('qr-scanner')).toHaveAttribute(
        'data-status',
        'scanning',
      ),
    )
    expect(
      screen.queryByRole('button', {
        name: 'Flashlight',
      }),
    ).not.toBeInTheDocument()
  })
})

describe('QrScanner self-hosted wasm', () => {
  it('loads the ponyfill .wasm from wasmUrl when the browser has no detector', async () => {
    vi.stubGlobal('BarcodeDetector', undefined)
    getUserMedia.mockResolvedValue(fakeStream().stream)

    render(
      <QrScanner
        label="Scan"
        onScan={vi.fn()}
        wasmUrl="/static/zxing_reader.wasm"
      />,
    )

    await waitFor(() =>
      expect(prepareZXingModule).toHaveBeenCalledWith(
        expect.objectContaining({
          overrides: expect.anything(),
        }),
      ),
    )
    const options = prepareZXingModule.mock.lastCall?.[0] as {
      overrides: {
        locateFile: (path: string, prefix: string) => string
      }
    }
    expect(options.overrides.locateFile('zxing_reader.wasm', '')).toBe(
      '/static/zxing_reader.wasm',
    )
    await waitFor(() => expect(detect).toHaveBeenCalled())
  })

  it('reports unsupported when the .wasm at wasmUrl cannot be loaded', async () => {
    const onUnavailable = vi.fn()
    vi.stubGlobal('BarcodeDetector', undefined)
    prepareZXingModule.mockImplementationOnce(() =>
      Promise.reject(new Error('404')),
    )
    getUserMedia.mockResolvedValue(fakeStream().stream)

    render(
      <QrScanner
        label="Scan"
        onScan={vi.fn()}
        onUnavailable={onUnavailable}
        wasmUrl="/missing.wasm"
      />,
    )

    await waitFor(() =>
      expect(onUnavailable).toHaveBeenCalledWith('unsupported'),
    )
    expect(screen.getByTestId('qr-scanner')).toHaveAttribute(
      'data-reason',
      'unsupported',
    )
    expect(detect).not.toHaveBeenCalled()
  })
})

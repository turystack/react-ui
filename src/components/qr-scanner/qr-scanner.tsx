import { CameraIcon, FlashlightIcon } from '@turystack/react-icons'
import { useEffect, useRef, useState } from 'react'
import { tv } from 'tailwind-variants'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { Toggle } from '@/components/toggle'
import { useTuryMessages } from '@/components/tury-messages-provider'

import {
  createQrScannerDetector,
  type QrScannerDetector,
} from './qr-scanner.detector'
import type {
  QrScannerFormat,
  QrScannerProps,
  QrScannerStatus,
  QrScannerUnavailableReason,
} from './qr-scanner.types'

/** How long the same decoded value is ignored after it was last seen. */
const REPEAT_WINDOW_MILLISECONDS = 2000

/** Pause between two decode attempts on the live video. */
const DECODE_INTERVAL_MILLISECONDS = 150

/** `HTMLMediaElement.HAVE_CURRENT_DATA`: the video has a frame to read. */
const VIDEO_HAS_FRAME = 2

const DEFAULT_FORMATS: QrScannerFormat[] = ['qr_code']

export const styles = tv({
  defaultVariants: {
    facing: 'environment',
    status: 'starting',
  },
  slots: {
    feed: 'qr-scanner-feed absolute inset-0',
    frame:
      'qr-scanner-frame pointer-events-none absolute inset-[14%] rounded-lg border-2 border-primary outline outline-[100vmax] outline-black/40',
    manual: 'qr-scanner-manual flex w-full items-center gap-2',
    manualField: 'qr-scanner-manual-field min-w-0 flex-1',
    overlay:
      'qr-scanner-overlay absolute inset-0 flex flex-col items-center justify-center gap-3 bg-muted p-6 text-center',
    overlayIcon: 'qr-scanner-overlay-icon size-8 text-muted-foreground',
    root: 'qr-scanner-root m-0 flex w-full min-w-0 flex-col gap-3 border-0 p-0',
    status: 'qr-scanner-status text-center text-muted-foreground text-sm',
    torch: 'qr-scanner-torch absolute top-2 right-2',
    video: 'qr-scanner-video block size-full object-cover',
    viewport:
      'qr-scanner-viewport relative aspect-square w-full overflow-hidden rounded-lg bg-muted',
  },
  variants: {
    facing: {
      environment: {},
      user: {
        video: '-scale-x-100',
      },
    },
    status: {
      manual: {},
      paused: {
        frame: 'border-muted-foreground',
      },
      scanning: {
        frame: 'animate-pulse motion-reduce:animate-none',
      },
      starting: {
        frame: 'invisible',
        video: 'invisible',
      },
      unavailable: {
        frame: 'invisible',
        video: 'invisible',
      },
    },
  },
})

type CameraState =
  | {
      kind: 'starting'
    }
  | {
      kind: 'live'
    }
  | {
      kind: 'unavailable'
      reason: QrScannerUnavailableReason
    }

type TorchCapabilities = {
  torch?: boolean
}

function stopStream(stream: MediaStream) {
  for (const track of stream.getTracks()) {
    track.stop()
  }
}

/** Why the camera cannot even be asked for, or null when it can. */
function cameraPrecondition(): QrScannerUnavailableReason | null {
  if (typeof window !== 'undefined' && window.isSecureContext === false) {
    return 'insecure'
  }

  if (
    typeof navigator === 'undefined' ||
    typeof navigator.mediaDevices?.getUserMedia !== 'function'
  ) {
    return 'unsupported'
  }

  return null
}

/** Maps a `getUserMedia` rejection to the reason the person is shown. */
function reasonOfCameraError(error: unknown): QrScannerUnavailableReason {
  const name =
    typeof error === 'object' && error !== null && 'name' in error
      ? String(error.name)
      : ''

  switch (name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
    case 'SecurityError':
      return 'denied'
    case 'NotFoundError':
    case 'DevicesNotFoundError':
    case 'OverconstrainedError':
      return 'noCamera'
    default:
      return 'failed'
  }
}

function QrScanner({
  facing = 'environment',
  formats = DEFAULT_FORMATS,
  label,
  onScan,
  onUnavailable,
  paused = false,
  source = 'both',
  wasmUrl,
}: QrScannerProps) {
  const labels = useTuryMessages()
  const cameraEnabled = source !== 'manual'
  const manualEnabled = source !== 'camera'

  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const detectorRef = useRef<{
    key: string
    detector: Promise<QrScannerDetector>
  } | null>(null)
  const lastReadRef = useRef<{
    value: string
    seenAt: number
  } | null>(null)
  const onScanRef = useRef(onScan)
  const onUnavailableRef = useRef(onUnavailable)
  onScanRef.current = onScan
  onUnavailableRef.current = onUnavailable

  const [camera, setCamera] = useState<CameraState>({
    kind: 'starting',
  })
  const [attempt, setAttempt] = useState(0)
  const [torchAvailable, setTorchAvailable] = useState(false)
  const [torchOn, setTorchOn] = useState(false)
  const [manualValue, setManualValue] = useState('')

  const formatsKey = (formats.length > 0 ? formats : DEFAULT_FORMATS).join(',')
  const detectorKey = `${formatsKey}|${wasmUrl ?? ''}`

  useEffect(() => {
    if (!cameraEnabled) {
      return
    }

    let cancelled = false

    setTorchAvailable(false)
    setTorchOn(false)

    const precondition = cameraPrecondition()

    if (precondition) {
      setCamera({
        kind: 'unavailable',
        reason: precondition,
      })
      return
    }

    setCamera({
      kind: 'starting',
    })

    navigator.mediaDevices
      .getUserMedia({
        audio: false,
        video: {
          facingMode: {
            ideal: facing,
          },
        },
      })
      .then((stream) => {
        if (cancelled) {
          stopStream(stream)
          return
        }

        streamRef.current = stream

        const video = videoRef.current

        if (video) {
          video.srcObject = stream
          video.play()?.catch(() => undefined)
        }

        const [track] = stream.getVideoTracks()
        const capabilities = track?.getCapabilities?.() as
          | TorchCapabilities
          | undefined

        setTorchAvailable(capabilities?.torch === true)
        setCamera({
          kind: 'live',
        })
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setCamera({
            kind: 'unavailable',
            reason: reasonOfCameraError(error),
          })
        }
      })

    return () => {
      cancelled = true

      if (streamRef.current) {
        stopStream(streamRef.current)
        streamRef.current = null
      }

      if (videoRef.current) {
        videoRef.current.srcObject = null
      }
    }
  }, [cameraEnabled, facing, attempt])

  useEffect(() => {
    if (camera.kind === 'unavailable') {
      onUnavailableRef.current?.(camera.reason)
    }
  }, [camera])

  const live = camera.kind === 'live'

  useEffect(() => {
    if (!live || paused) {
      return
    }

    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined

    if (detectorRef.current?.key !== detectorKey) {
      detectorRef.current = {
        detector: createQrScannerDetector(
          formatsKey.split(',') as QrScannerFormat[],
          wasmUrl,
        ),
        key: detectorKey,
      }
    }

    const detectorPromise = detectorRef.current.detector

    const deliver = (value: string) => {
      const now = Date.now()
      const lastRead = lastReadRef.current
      const repeated =
        lastRead !== null &&
        lastRead.value === value &&
        now - lastRead.seenAt < REPEAT_WINDOW_MILLISECONDS

      lastReadRef.current = {
        seenAt: now,
        value,
      }

      if (!repeated) {
        onScanRef.current(value)
      }
    }

    const tick = async () => {
      let detector: QrScannerDetector

      try {
        detector = await detectorPromise
      } catch {
        if (!cancelled) {
          detectorRef.current = null

          if (streamRef.current) {
            stopStream(streamRef.current)
            streamRef.current = null
          }

          setCamera({
            kind: 'unavailable',
            reason: 'unsupported',
          })
        }
        return
      }

      if (cancelled) {
        return
      }

      const video = videoRef.current

      if (video && video.readyState >= VIDEO_HAS_FRAME) {
        try {
          const detections = await detector.detect(video)
          const value = detections.find(
            (detection) => detection.rawValue !== '',
          )?.rawValue

          if (!cancelled && value !== undefined) {
            deliver(value)
          }
        } catch {
          // A frame the decoder could not read; the next one is tried.
        }
      }

      if (!cancelled) {
        timer = setTimeout(tick, DECODE_INTERVAL_MILLISECONDS)
      }
    }

    tick()

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [live, paused, formatsKey, wasmUrl, detectorKey])

  const changeTorch = (pressed: boolean) => {
    const [track] = streamRef.current?.getVideoTracks() ?? []

    if (!track) {
      return
    }

    track
      .applyConstraints({
        advanced: [
          {
            torch: pressed,
          } as MediaTrackConstraintSet,
        ],
      })
      .then(() => setTorchOn(pressed))
      .catch(() => setTorchAvailable(false))
  }

  const submitManual = () => {
    const value = manualValue.trim()

    if (paused || value === '') {
      return
    }

    setManualValue('')
    onScanRef.current(value)
  }

  const status: QrScannerStatus = !cameraEnabled
    ? 'manual'
    : camera.kind === 'unavailable'
      ? 'unavailable'
      : camera.kind === 'starting'
        ? 'starting'
        : paused
          ? 'paused'
          : 'scanning'

  const statusText =
    camera.kind === 'unavailable'
      ? labels.qrScanner[camera.reason]
      : {
          manual: '',
          paused: labels.qrScanner.paused,
          scanning: labels.qrScanner.scanning,
          starting: labels.qrScanner.starting,
          unavailable: '',
        }[status]

  const retryable =
    camera.kind === 'unavailable' &&
    (camera.reason === 'denied' || camera.reason === 'failed')

  const {
    feed,
    frame,
    manual,
    manualField,
    overlay,
    overlayIcon,
    root,
    status: statusSlot,
    torch,
    video,
    viewport,
  } = styles({
    facing,
    status,
  })

  return (
    <fieldset
      aria-label={label}
      className={root()}
      data-facing={facing}
      data-reason={camera.kind === 'unavailable' ? camera.reason : undefined}
      data-source={source}
      data-status={status}
      data-testid="qr-scanner"
    >
      {cameraEnabled ? (
        <>
          <div className={viewport()} data-testid="qr-scanner-viewport">
            <div
              aria-hidden="true"
              className={feed()}
              data-testid="qr-scanner-feed"
            >
              <video
                autoPlay
                className={video()}
                data-testid="qr-scanner-video"
                muted
                playsInline
                ref={videoRef}
              />
              <span className={frame()} data-testid="qr-scanner-frame" />
            </div>
            {camera.kind === 'unavailable' ? (
              <div className={overlay()} data-testid="qr-scanner-overlay">
                <CameraIcon aria-hidden="true" className={overlayIcon()} />
                {retryable ? (
                  <Button
                    onClick={() => setAttempt((current) => current + 1)}
                    size="sm"
                    variant="outline"
                  >
                    {labels.qrScanner.retry}
                  </Button>
                ) : null}
              </div>
            ) : null}
            {live && torchAvailable ? (
              <span className={torch()} data-testid="qr-scanner-torch">
                <Toggle
                  ariaLabel={labels.qrScanner.torch}
                  onChange={changeTorch}
                  pressed={torchOn}
                  size="sm"
                  variant="outline"
                >
                  <FlashlightIcon aria-hidden="true" />
                </Toggle>
              </span>
            ) : null}
          </div>
          <p
            aria-live="polite"
            className={statusSlot()}
            data-testid="qr-scanner-status"
            role="status"
          >
            {statusText}
          </p>
        </>
      ) : null}
      {manualEnabled ? (
        <div className={manual()} data-testid="qr-scanner-manual">
          <div className={manualField()}>
            <Input
              ariaLabel={labels.qrScanner.manualEntry}
              autoComplete="off"
              data-testid="qr-scanner-manual-field"
              onChange={(value) => setManualValue(value ?? '')}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  submitManual()
                }
              }}
              placeholder={labels.qrScanner.manualEntry}
              readOnly={paused}
              value={manualValue}
            />
          </div>
          <Button
            size="md"
            disabled={paused}
            onClick={submitManual}
            variant="outline"
          >
            {labels.qrScanner.submit}
          </Button>
        </div>
      ) : null}
    </fieldset>
  )
}

export { QrScanner }

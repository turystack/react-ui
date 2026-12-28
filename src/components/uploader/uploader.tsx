import { useRef, useState } from 'react'

import { Button } from '@/components/button'
import { FilePicker } from '@/components/file-picker'
import type { FileRejection } from '@/components/file-picker/file-picker.types'
import { matchesAccept } from '@/components/file-picker/file-picker.utils'
import { readableBytes } from '@/components/file-size-text/file-size-text.utils'
import { useFormat } from '@/components/format-provider/use-format'
import { Progress } from '@/components/progress'
import { useTuryMessages } from '@/components/tury-messages-provider'
import {
  AlertCircle,
  CheckCircle,
  Clock,
  Info,
  Upload,
  X,
} from '@/internal/icons'
import { axes } from '@/support/utils'

import { styles } from './uploader.styles'
import type {
  UploaderItem,
  UploaderItemStatus,
  UploaderProps,
  UploaderRejection,
  UploaderRejectionReason,
} from './uploader.types'
import {
  hasImageBounds,
  outOfBounds,
  readImageDimensions,
  typeList,
} from './uploader.utils'

const STATUS_ICONS: Record<UploaderItemStatus, typeof Clock> = {
  canceled: Info,
  failed: AlertCircle,
  saved: CheckCircle,
  selected: Clock,
  uploading: Upload,
}

const PICKER_REASONS: Record<FileRejection['reason'], UploaderRejectionReason> =
  {
    accept: 'accept',
    maxFileSize: 'maxSize',
    maxFiles: 'maxFiles',
  }

function Uploader({
  accept,
  disabledReason,
  hideLimits = false,
  imageBounds,
  items,
  maxFiles,
  maxSize,
  onCancel,
  onReject,
  onRemove,
  onReplace,
  onRetry,
  onSelect,
  size,
}: UploaderProps) {
  const labels = useTuryMessages()
  const { locale } = useFormat()
  const [rejections, setRejections] = useState<UploaderRejection[]>([])
  const replaceInputRef = useRef<HTMLInputElement>(null)
  const replaceTargetRef = useRef<string | null>(null)
  // The picker reports refusals just before it hands over what it accepted;
  // they wait here so one pick ends in one list, image checks included.
  const pendingRef = useRef<UploaderRejection[] | null>(null)

  const acceptList = accept?.join(',')
  const bounded = hasImageBounds(imageBounds)
  const full = maxFiles !== undefined && items.length >= maxFiles
  const fullReason =
    full && maxFiles !== undefined ? labels.uploader.full(maxFiles) : undefined
  const pickerReason = disabledReason ?? fullReason
  // An empty line, not a missing one: without it the picker states the types.
  const limits = hideLimits ? '' : limitParts().join(' · ') || undefined
  const {
    root,
    rejections: rejectionsBox,
    ...slots
  } = styles({
    size,
  })

  function limitParts() {
    const parts: string[] = []

    if (accept !== undefined && accept.length > 0) {
      parts.push(
        labels.uploader.types(
          typeList(accept, labels.uploader.anyOfKind, locale),
        ),
      )
    }

    if (maxSize !== undefined) {
      parts.push(labels.uploader.maxSize(readableBytes(maxSize, locale)))
    }

    if (maxFiles !== undefined) {
      parts.push(labels.uploader.maxFiles(maxFiles))
    }

    const hasMinimum =
      imageBounds?.minWidth !== undefined ||
      imageBounds?.minHeight !== undefined
    const hasMaximum =
      imageBounds?.maxWidth !== undefined ||
      imageBounds?.maxHeight !== undefined

    if (hasMinimum) {
      parts.push(
        labels.uploader.imageAtLeast(
          imageBounds?.minWidth,
          imageBounds?.minHeight,
        ),
      )
    }

    if (hasMaximum) {
      parts.push(
        labels.uploader.imageAtMost(
          imageBounds?.maxWidth,
          imageBounds?.maxHeight,
        ),
      )
    }

    return parts
  }

  function report(found: UploaderRejection[]) {
    setRejections(found)

    if (found.length > 0) {
      onReject?.(found)
    }
  }

  /** Splits files by the image bounds; a file that cannot be read passes. */
  async function measure(files: File[]) {
    const accepted: File[] = []
    const refused: UploaderRejection[] = []

    if (!(bounded && imageBounds)) {
      return {
        accepted: files,
        refused,
      }
    }

    for (const file of files) {
      const dimensions = await readImageDimensions(file)

      if (dimensions === undefined) {
        accepted.push(file)

        continue
      }

      const outside = outOfBounds(dimensions, imageBounds)

      if (outside) {
        refused.push({
          dimensions,
          file,
          reason: 'imageBounds',
        })
      } else {
        accepted.push(file)
      }
    }

    return {
      accepted,
      refused,
    }
  }

  function pickerRejected(found: FileRejection[]) {
    const mapped = found.map((rejection) => ({
      file: rejection.file,
      reason: PICKER_REASONS[rejection.reason],
    }))

    pendingRef.current = mapped

    // Nothing was accepted, so `pickerSelected` will not come to collect them.
    queueMicrotask(() => {
      if (pendingRef.current === mapped) {
        pendingRef.current = null
        report(mapped)
      }
    })
  }

  function pickerSelected(files: File[]) {
    const earlier = pendingRef.current ?? []

    pendingRef.current = null

    if (!bounded) {
      report(earlier)
      onSelect(files)

      return
    }

    void measure(files).then(({ accepted, refused }) => {
      report([...earlier, ...refused])

      if (accepted.length > 0) {
        onSelect(accepted)
      }
    })
  }

  async function replaceWith(id: string, file: File) {
    const typeAccepted = matchesAccept(file, acceptList)
    const tooLarge = maxSize !== undefined && file.size > maxSize

    if (!typeAccepted) {
      report([
        {
          file,
          reason: 'accept',
        },
      ])

      return
    }

    if (tooLarge) {
      report([
        {
          file,
          reason: 'maxSize',
        },
      ])

      return
    }

    const { refused } = await measure([file])

    report(refused)

    if (refused.length === 0) {
      onReplace(id, file)
    }
  }

  function reasonOf(rejection: UploaderRejection) {
    switch (rejection.reason) {
      case 'accept':
        return labels.uploader.rejectedAccept
      case 'imageBounds':
        return labels.uploader.rejectedImageBounds(
          rejection.dimensions?.width ?? 0,
          rejection.dimensions?.height ?? 0,
        )
      case 'maxFiles':
        return labels.uploader.rejectedMaxFiles(maxFiles ?? 0)
      case 'maxSize':
        return labels.uploader.rejectedMaxSize(
          readableBytes(maxSize ?? 0, locale),
        )
      default:
        return ''
    }
  }

  function statusText(item: UploaderItem) {
    switch (item.status) {
      case 'canceled':
        return labels.uploader.canceled
      case 'failed':
        return item.error ?? labels.uploader.failed
      case 'saved':
        return labels.uploader.saved
      case 'uploading':
        return labels.uploader.uploading(percentOf(item))
      default:
        return labels.uploader.selected
    }
  }

  function renderActions(item: UploaderItem) {
    const removable = item.status !== 'uploading'
    const retryable = item.status === 'failed' || item.status === 'canceled'

    return (
      <div className={slots.fileActions()}>
        {item.status === 'uploading' && (
          <Button
            ariaLabel={labels.uploader.cancelFile(item.name)}
            data-testid="uploader-cancel"
            onClick={() => onCancel(item.id)}
            size="sm"
            variant="ghost"
          >
            {labels.uploader.cancel}
          </Button>
        )}
        {retryable && (
          <Button
            ariaLabel={labels.uploader.retryFile(item.name)}
            data-testid="uploader-retry"
            disabledReason={disabledReason}
            onClick={() => onRetry(item.id)}
            size="sm"
            variant="outline"
          >
            {labels.uploader.retry}
          </Button>
        )}
        {item.status === 'saved' && (
          <Button
            ariaLabel={labels.uploader.replaceFile(item.name)}
            data-testid="uploader-replace"
            disabledReason={disabledReason}
            onClick={() => {
              replaceTargetRef.current = item.id
              replaceInputRef.current?.click()
            }}
            size="sm"
            variant="outline"
          >
            {labels.uploader.replace}
          </Button>
        )}
        {removable && (
          <Button
            ariaLabel={labels.uploader.remove(item.name)}
            data-testid="uploader-remove"
            onClick={() => onRemove(item.id)}
            size="icon-sm"
            variant="ghost"
          >
            <X className="uploader-remove-icon size-4" />
          </Button>
        )}
      </div>
    )
  }

  return (
    <div
      className={root()}
      {...axes(styles, {
        size,
      })}
      data-blocked={pickerReason === undefined ? undefined : ''}
      data-testid="uploader-root"
    >
      <FilePicker
        accept={acceptList}
        count={items.length}
        description={limits}
        disabledReason={pickerReason}
        maxFileSize={maxSize}
        maxFiles={maxFiles}
        onReject={pickerRejected}
        onSelect={pickerSelected}
        size={size}
        testId="uploader"
      />

      <div aria-live="polite" role="status">
        {rejections.length > 0 && (
          <div className={rejectionsBox()} data-testid="uploader-rejections">
            <ul
              aria-label={labels.uploader.rejections}
              className={slots.rejectionList()}
            >
              {rejections.map((rejection, index) => (
                <li
                  className={slots.rejection()}
                  data-reason={rejection.reason}
                  data-testid="uploader-rejection"
                  key={`${rejection.file.name}-${index}`}
                >
                  <AlertCircle className={slots.rejectionIcon()} />
                  <span className={slots.rejectionName()}>
                    {rejection.file.name}
                  </span>
                  <span className={slots.rejectionReason()}>
                    {reasonOf(rejection)}
                  </span>
                </li>
              ))}
            </ul>
            <Button
              ariaLabel={labels.uploader.dismiss}
              data-testid="uploader-dismiss"
              onClick={() => setRejections([])}
              size="icon-xs"
              variant="ghost"
            >
              <X className="uploader-dismiss-icon size-3.5" />
            </Button>
          </div>
        )}
      </div>

      {items.length > 0 && (
        <ul className={slots.fileList()} data-testid="uploader-file-list">
          {items.map((item) => {
            const Icon = STATUS_ICONS[item.status]
            const percent = percentOf(item)
            const { fileIcon, fileItem, fileMeta } = styles({
              size,
              status: item.status,
            })

            return (
              <li
                className={fileItem()}
                data-status={item.status}
                data-testid="uploader-file-item"
                key={item.id}
              >
                <Icon aria-hidden className={fileIcon()} />
                <div className={slots.fileBody()}>
                  <span
                    className={slots.fileName()}
                    data-testid="uploader-file-name"
                  >
                    {item.name}
                  </span>
                  <span className={fileMeta()} data-testid="uploader-file-meta">
                    {item.size === undefined
                      ? statusText(item)
                      : `${readableBytes(item.size, locale)} · ${statusText(item)}`}
                  </span>
                  {item.status === 'uploading' && (
                    <div className={slots.progress()}>
                      <Progress
                        ariaLabel={labels.uploader.uploading(percent)}
                        size="sm"
                        value={percent}
                      />
                    </div>
                  )}
                </div>
                {renderActions(item)}
              </li>
            )
          })}
        </ul>
      )}

      <input
        accept={acceptList}
        data-testid="uploader-replace-input"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          const target = replaceTargetRef.current

          event.target.value = ''
          replaceTargetRef.current = null

          if (file && target !== null) {
            void replaceWith(target, file)
          }
        }}
        ref={replaceInputRef}
        type="file"
      />
    </div>
  )
}

/** The item's progress clamped to 0–100; undefined when it gave none. */
function percentOf(item: UploaderItem) {
  if (item.progress === undefined) {
    return undefined
  }

  return Math.round(Math.min(100, Math.max(0, item.progress)))
}

export { Uploader }

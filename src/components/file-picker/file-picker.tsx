import { useCallback, useId, useRef, useState } from 'react'
import {
  DisabledReason,
  describedBy,
} from '@/components/tooltip/tooltip.composed'
import { useTuryMessages } from '@/components/tury-messages-provider'
import { Upload } from '@/internal/icons'
import { axes } from '@/support/utils'

import { styles } from './file-picker.styles'
import type { FilePickerProps, FileRejection } from './file-picker.types'
import { matchesAccept } from './file-picker.utils'

export function FilePicker({
  accept,
  count = 0,
  description,
  disabled,
  disabledReason,
  maxFileSize,
  maxFiles,
  onReject,
  onSelect,
  size,
  testId = 'file-picker',
}: FilePickerProps) {
  const labels = useTuryMessages()
  const inputRef = useRef<HTMLInputElement>(null)
  const hintId = useId()
  const descriptionId = useId()
  const [dragOver, setDragOver] = useState(false)
  const blocked = Boolean(disabledReason)
  const inert = disabled === true || blocked
  const line = description ?? (accept ? labels.filePicker.accepted(accept) : '')
  const hasLine = line !== ''
  const { accepted, dropzone, hint, icon, root, text } = styles({
    blocked,
    disabled,
    dragOver,
    size,
  })

  const take = useCallback(
    (incoming: File[]) => {
      if (inert) {
        return
      }

      const rejections: FileRejection[] = []
      let allowed = incoming.filter((file) => {
        const typeAccepted = matchesAccept(file, accept)

        if (!typeAccepted) {
          rejections.push({
            file,
            reason: 'accept',
          })
        }

        return typeAccepted
      })

      if (maxFileSize) {
        allowed = allowed.filter((file) => {
          if (file.size <= maxFileSize) {
            return true
          }

          rejections.push({
            file,
            reason: 'maxFileSize',
          })

          return false
        })
      }

      if (maxFiles) {
        const remaining = Math.max(0, maxFiles - count)

        for (const file of allowed.slice(remaining)) {
          rejections.push({
            file,
            reason: 'maxFiles',
          })
        }

        allowed = allowed.slice(0, remaining)
      }

      if (rejections.length > 0) {
        onReject?.(rejections)
      }

      if (allowed.length === 0) {
        return
      }

      onSelect(allowed)
    },
    [accept, count, inert, maxFileSize, maxFiles, onReject, onSelect],
  )

  return (
    <div
      className={root()}
      {...axes(styles, {
        size,
      })}
      data-disabled={inert ? '' : undefined}
      data-testid={`${testId}-zone`}
    >
      <DisabledReason display="block" reason={disabledReason}>
        {(a11y) => (
          <button
            {...a11y}
            aria-describedby={describedBy(
              a11y['aria-describedby'],
              hasLine && descriptionId,
            )}
            aria-disabled={blocked || undefined}
            aria-labelledby={hintId}
            className={dropzone()}
            data-testid={`${testId}-dropzone`}
            disabled={disabled}
            onClick={() => {
              if (!inert) {
                inputRef.current?.click()
              }
            }}
            onDragLeave={() => setDragOver(false)}
            onDragOver={(event) => {
              event.preventDefault()

              if (!inert) {
                setDragOver(true)
              }
            }}
            onDrop={(event) => {
              event.preventDefault()
              setDragOver(false)
              take(Array.from(event.dataTransfer.files))
            }}
            type="button"
          >
            <Upload className={icon()} />
            <span className={text()}>
              <span className={hint()} id={hintId}>
                {labels.filePicker.hint}
              </span>
              {hasLine && (
                <span
                  className={accepted()}
                  data-testid={`${testId}-description`}
                  id={descriptionId}
                >
                  {line}
                </span>
              )}
            </span>
          </button>
        )}
      </DisabledReason>
      <input
        accept={accept}
        data-testid={`${testId}-input`}
        hidden
        multiple={!maxFiles || maxFiles > 1}
        onChange={(event) => {
          take(Array.from(event.target.files ?? []))

          if (inputRef.current) {
            inputRef.current.value = ''
          }
        }}
        ref={inputRef}
        type="file"
      />
    </div>
  )
}

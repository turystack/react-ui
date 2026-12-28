import { useEffect, useRef, useState } from 'react'
import { tv } from 'tailwind-variants'
import { useCopyToClipboard } from 'usehooks-ts'
import type { ButtonSize } from '@/components/button'
import { ComposedButton } from '@/components/button/button.composed'
import { useTuryMessages } from '@/components/tury-messages-provider'
import { Check, ClipboardList } from '@/internal/icons'

import type { CopyButtonProps, CopyButtonSize } from './copy-button.types'

export const styles = tv({
  variants: {
    block: {
      true: {
        root: 'flex w-full',
      },
    },
    /**
     * The two texts share one grid cell, so the button is as wide as the
     * longer one and does not jump when "Copy Pix code" becomes "Copied".
     * The idle text fades with opacity, not `invisible`: visibility would take
     * it out of the accessibility tree, and it is what names the button.
     */
    copied: {
      false: {
        copiedText: 'opacity-0',
      },
      true: {
        idleText: 'opacity-0',
      },
    },
  },
  slots: {
    copiedText:
      'copy-button-copied-text col-start-1 row-start-1 transition-opacity duration-150',
    idleText:
      'copy-button-idle-text col-start-1 row-start-1 transition-opacity duration-150',
    label: 'copy-button-label inline-grid justify-items-center',
    // `relative`: the visually-hidden status is absolutely positioned, and
    // without a positioned ancestor it escapes to the nearest one up the tree
    // — outside a scrolling pane, where it stretched the pane's scroll area and
    // threw scroll-to-anchor off. Here it stays inside the button's own box.
    root: 'copy-button relative inline-flex shrink-0 items-center',
    status: 'copy-button-status sr-only',
    trigger: 'copy-button-trigger',
  },
})

/** How long the check and the announcement stay after a copy. */
export const COPIED_FOR_MILLISECONDS = 2000

const ICON_SIZE: Record<CopyButtonSize, ButtonSize> = {
  lg: 'icon-lg',
  md: 'icon-md',
  sm: 'icon-sm',
  xs: 'icon-xs',
}

const TEXT_SIZE: Record<CopyButtonSize, ButtonSize> = {
  lg: 'lg',
  md: 'md',
  sm: 'sm',
  xs: 'sm',
}

export function CopyButton({
  ariaLabel,
  block = false,
  copiedLabel,
  'data-testid': testId = 'copy-button',
  label,
  onCopy,
  size = 'sm',
  value,
  variant = 'ghost',
}: CopyButtonProps) {
  const labels = useTuryMessages()
  const [copied, setCopied] = useState(false)
  const [, copy] = useCopyToClipboard()
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const {
    copiedText,
    idleText,
    label: labelSlot,
    root,
    status,
    trigger,
  } = styles({ block, copied })
  const iconOnly = label === undefined || label === null || label === false
  const confirmation = copiedLabel ?? labels.common.copied
  // The live region speaks text, so a node confirmation is announced as the
  // shared label instead.
  const announcement =
    typeof confirmation === 'string' ? confirmation : labels.common.copied

  useEffect(() => () => clearTimeout(timer.current), [])

  async function handleClick() {
    const written = await copy(value)

    if (!written) {
      return
    }

    setCopied(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(false), COPIED_FOR_MILLISECONDS)
    onCopy?.(value)
  }

  const icon = copied ? (
    <Check data-testid={`${testId}-copied-icon`} />
  ) : (
    <ClipboardList data-testid={`${testId}-icon`} />
  )

  return (
    <span
      className={root()}
      data-block={block || undefined}
      data-size={size}
      data-variant={variant}
    >
      <ComposedButton
        ariaLabel={iconOnly ? (ariaLabel ?? labels.common.copy) : ariaLabel}
        block={block}
        className={trigger()}
        data-testid={testId}
        leftSection={iconOnly ? undefined : icon}
        onClick={() => {
          void handleClick()
        }}
        size={iconOnly ? ICON_SIZE[size] : TEXT_SIZE[size]}
        variant={variant}
      >
        {iconOnly ? (
          icon
        ) : (
          <span
            className={labelSlot()}
            data-copied={copied || undefined}
            data-testid={`${testId}-label`}
          >
            <span className={idleText()} data-testid={`${testId}-idle-text`}>
              {label}
            </span>
            {/* Seen, not heard: the name stays the label, and the status below announces the copy. */}
            <span
              aria-hidden="true"
              className={copiedText()}
              data-testid={`${testId}-copied-text`}
            >
              {confirmation}
            </span>
          </span>
        )}
      </ComposedButton>
      <span
        aria-live="polite"
        className={status()}
        data-testid={`${testId}-status`}
        role="status"
      >
        {copied ? announcement : ''}
      </span>
    </span>
  )
}

import { AlertDialog } from '@base-ui/react/alert-dialog'
import type { FormEvent, MouseEvent } from 'react'
import { useEffect, useRef, useState } from 'react'
import { tv } from 'tailwind-variants'

import { Button } from '@/components/button'
import { ComposedButton } from '@/components/button/button.composed'
import { usePortalContainer } from '@/components/portal-provider'
import { SheetStackContext } from '@/components/sheet/sheet.stack'
import { useTuryMessages } from '@/components/tury-messages-provider'

import { useHeldWhileClosing } from '@/hooks/use-held-while-closing'

import { useConfirmChallenge } from './confirm.challenge'
import type { ConfirmProps } from './confirm.types'

const confirm = tv({
  slots: {
    backdrop: [
      'confirm-backdrop fixed inset-0 isolate z-50 bg-overlay backdrop-blur-overlay',
      'data-open:fade-in-0 duration-100 data-open:animate-in',
      'data-closed:fade-out-0 data-closed:animate-out data-closed:fill-mode-forwards',
    ],
    content: 'confirm-content text-sm sm:contain-inline-size',
    challenge: 'confirm-challenge flex flex-col gap-2 sm:contain-inline-size',
    description: 'confirm-description text-muted-foreground text-sm',
    error: 'confirm-error text-destructive text-sm sm:contain-inline-size',
    footer:
      'confirm-footer flex flex-col-reverse gap-2 sm:flex-row sm:justify-end',
    header: 'confirm-header flex flex-col gap-1.5 sm:contain-inline-size',
    popup: [
      'confirm-popup fixed top-1/2 left-1/2 z-50 grid w-full max-w-sm grid-cols-1',
      // Only the buttons widen it: a long action ("Finish and charge $250.00")
      // has to fit, while the text keeps wrapping at the usual width.
      'sm:w-fit sm:min-w-96 sm:max-w-md',
      '-translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl bg-popover p-5',
      'text-popover-foreground shadow-xl outline-none ring-1 ring-foreground/10',
      'data-open:fade-in-0 data-open:zoom-in-95 duration-100 data-open:animate-in',
      'data-closed:fade-out-0 data-closed:zoom-out-95 data-closed:animate-out data-closed:fill-mode-forwards',
      // Leaving, it shows what it held; nothing in it answers any more.
      'data-closed:pointer-events-none',
    ],
    title: 'confirm-title font-heading font-medium text-base',
  },
})

const {
  backdrop,
  challenge,
  content: contentSlot,
  description,
  error,
  footer,
  header,
  popup,
  title,
} = confirm()

function causeMessage(cause: unknown, fallback: string) {
  return cause instanceof Error && cause.message ? cause.message : fallback
}

function Confirm(properties: ConfirmProps) {
  const {
    open,
    title: titleText,
    description: descriptionText,
    content,
    confirmText,
    cancelText,
    confirmProps,
    cancelProps,
    onCancel,
    onClose,
  } = properties

  const labels = useTuryMessages()
  const portalContainer = usePortalContainer()

  const mode = properties.mode ?? 'simple'
  const [failure, setFailure] = useState<string>()
  const [confirmLoading, setConfirmLoading] = useState(false)
  const [cancelLoading, setCancelLoading] = useState(false)
  const [wasOpen, setWasOpen] = useState(open)
  // Which opening is on screen: an answer that arrives late belongs to the
  // one that asked, never to what the same dialog was opened for since.
  const opening = useRef(0)

  // On opening, not on closing: a refusal stays readable while it leaves.
  if (open !== wasOpen) {
    setWasOpen(open)

    if (open) {
      setFailure(undefined)
      setConfirmLoading(false)
      setCancelLoading(false)
    }
  }

  useEffect(() => {
    if (open) {
      opening.current += 1
    }
  }, [open])

  const challengeState = useConfirmChallenge(
    {
      acknowledgement:
        properties.mode === 'acknowledge'
          ? properties.acknowledgement
          : undefined,
      challengeLabel:
        properties.mode === 'typed' ||
        properties.mode === 'password' ||
        properties.mode === 'otp'
          ? properties.challengeLabel
          : undefined,
      challengePlaceholder:
        properties.mode === 'typed' ||
        properties.mode === 'password' ||
        properties.mode === 'otp'
          ? properties.challengePlaceholder
          : undefined,
      confirmationValue:
        properties.mode === 'typed' ? properties.confirmationValue : undefined,
      mode,
      otpPattern: properties.mode === 'otp' ? properties.otpPattern : undefined,
    },
    open,
  )

  const { blockedReason, collected, hintId } = challengeState

  function runConfirm() {
    if (
      properties.mode === 'typed' ||
      properties.mode === 'password' ||
      properties.mode === 'otp'
    ) {
      return properties.onConfirm?.(collected)
    }

    return properties.onConfirm?.()
  }

  const handleConfirm = async () => {
    if (blockedReason) {
      return
    }

    const asked = opening.current
    const isCurrent = () => opening.current === asked

    setFailure(undefined)
    setConfirmLoading(true)
    try {
      await Promise.resolve(runConfirm())
    } catch (cause) {
      if (isCurrent()) {
        setFailure(causeMessage(cause, labels.confirm.error))
        setConfirmLoading(false)
      }

      return
    }

    if (isCurrent()) {
      setConfirmLoading(false)
      onClose?.()
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    await handleConfirm()
  }

  const handleCancel = async () => {
    const asked = opening.current

    setCancelLoading(true)
    try {
      await Promise.resolve(onCancel?.())
    } finally {
      if (opening.current === asked) {
        setCancelLoading(false)
      }
    }
  }

  function handleOverlayClick(event: MouseEvent<HTMLDivElement>) {
    event.stopPropagation()
  }

  function handleBackdropClick() {
    onClose?.()
  }

  /**
   * Base UI forces `disablePointerDismissal` on an alert dialog and this
   * component renders no trigger, so the primitive can only ever report a
   * close. Guarding on the reported state would be a branch nothing can take.
   */
  function handleOpenChange() {
    onClose?.()
  }

  /**
   * A blocked action stays in the tab order, disabled through aria-disabled
   * rather than the native attribute (Base UI's `focusableWhenDisabled`), and
   * describes itself with the reason — so the keyboard lands on the button
   * itself and hears why it will not act, instead of on a wrapper around a
   * dead one. Only while blocked: a caller's own `disabled` and the loading
   * state still take the button out of the tab order.
   */
  const blockedProps = blockedReason
    ? {
        'aria-describedby': hintId,
        focusableWhenDisabled: true,
      }
    : {}
  const hasBlockedReason = Boolean(blockedReason)

  // The challenge forgets its answer as it closes, and the text that asks for
  // it again must not be what the reader sees leaving.
  const shown = useHeldWhileClosing(
    open,
    <>
      <div className={header()} data-testid="confirm-header">
        <AlertDialog.Title className={title()} data-testid="confirm-title">
          {titleText}
        </AlertDialog.Title>
        <AlertDialog.Description
          className={description()}
          data-testid="confirm-description"
        >
          {descriptionText}
        </AlertDialog.Description>
      </div>
      {content && (
        <div className={contentSlot()} data-testid="confirm-content">
          {content}
        </div>
      )}
      {challengeState.present && (
        <form
          className={challenge()}
          data-testid="confirm-challenge"
          onSubmit={handleSubmit}
        >
          {challengeState.node}
        </form>
      )}
      {failure && (
        <p className={error()} data-testid="confirm-error" role="alert">
          {failure}
        </p>
      )}
      <div className={footer()} data-testid="confirm-footer">
        <AlertDialog.Close
          data-testid="confirm-cancel"
          render={
            <Button
              size="md"
              variant="outline"
              {...cancelProps}
              loading={cancelLoading}
              onClick={handleCancel}
            />
          }
        >
          {cancelText ?? labels.confirm.cancel}
        </AlertDialog.Close>
        <ComposedButton
          size="md"
          data-testid="confirm-action"
          {...confirmProps}
          {...blockedProps}
          disabled={confirmProps?.disabled || hasBlockedReason}
          loading={confirmLoading}
          onClick={handleConfirm}
        >
          {confirmText ?? labels.confirm.confirm}
        </ComposedButton>
      </div>
    </>,
  )

  return (
    <AlertDialog.Root onOpenChange={handleOpenChange} open={open}>
      <AlertDialog.Portal container={portalContainer}>
        <AlertDialog.Backdrop
          className={backdrop()}
          data-testid="confirm-backdrop"
          forceRender
          onClick={handleBackdropClick}
        />
        <AlertDialog.Popup
          className={popup()}
          data-testid="confirm-popup"
          onClick={handleOverlayClick}
        >
          {/* A stacked Sheet opened from here covers the confirm: a pile of its own. */}
          <SheetStackContext.Provider value={null}>
            {shown}
          </SheetStackContext.Provider>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}

export { Confirm }

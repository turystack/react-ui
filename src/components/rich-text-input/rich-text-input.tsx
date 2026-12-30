import { lazy, Suspense, useState } from 'react'

import { useFormFieldControl } from '@/components/form/form.context'
import { Skeleton } from '@/components/skeleton'
import { useTuryMessages } from '@/components/tury-messages-provider'
import { useIsHydrated } from '@/internal/use-is-hydrated'
import { axes } from '@/support/utils'

import { styles } from './rich-text-input.shared'
import type { RichTextInputProps } from './rich-text-input.types'

const DEFAULT_ROWS = 6

/**
 * The engine weighs more than the rest of a form, so it is a file of its own,
 * asked for by the first editor on screen. A page left open across a release
 * asks for a file that is gone: the plain field takes over, with the text.
 */
const Editor = lazy(() =>
  import('./rich-text-input.editor').then(
    ({ RichTextInputEditor }) => ({ default: RichTextInputEditor }),
    async () => {
      const { RichTextInputPlain } = await import('./rich-text-input.plain')

      return { default: RichTextInputPlain }
    },
  ),
)

function RichTextInputSkeleton() {
  const labels = useTuryMessages()
  const { area, loading, skeletonBar, toolbar } = styles()

  return (
    <>
      <div className={toolbar()}>
        <Skeleton height="md" width="md" />
      </div>
      <div className={area({ className: 'p-3' })} role="status">
        <span className={loading()}>{labels.richTextInput.loading}</span>
        <div className={skeletonBar()}>
          <Skeleton />
          <Skeleton width="lg" />
        </div>
      </div>
    </>
  )
}

/**
 * A field for a formatted text, delivered as Markdown: a description, a
 * policy, a contract — anything with titles and lists that RichText shows
 * later. Reach for Textarea when the text has no formatting.
 */
function RichTextInput({
  'aria-describedby': explicitDescribedBy,
  'aria-invalid': explicitInvalid,
  ariaLabel,
  autoFocus = false,
  'data-testid': testId = 'rich-text-input-content',
  defaultValue,
  disabled = false,
  fill = false,
  id: explicitId,
  lang,
  name,
  onBlur,
  onChange,
  onFocus,
  placeholder,
  readOnly = false,
  ref,
  required = false,
  rows = DEFAULT_ROWS,
  size = 'md',
  value,
}: RichTextInputProps) {
  const [written, setWritten] = useState(defaultValue ?? null)
  const current = value === undefined ? written : value
  // A group, not a labelable control: a <label for> cannot point at a text
  // area that is not a native one, so the label names it by id. It reports no
  // floating label either, and the field keeps its own above the toolbar.
  const control = useFormFieldControl(
    {
      describedBy: explicitDescribedBy,
      invalid: explicitInvalid,
    },
    { labelable: false },
  )
  const { root } = styles({ disabled, fill, size })

  function handleChange(next: string | null) {
    setWritten(next)
    onChange?.(next)
  }

  // The engine edits a real page, so a server draws the field's outline.
  const isHydrated = useIsHydrated()

  function handleBlur(event: React.FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      onBlur?.()
    }
  }

  function handleFocus(event: React.FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      onFocus?.()
    }
  }

  return (
    <div
      className={root()}
      {...axes(styles, { size })}
      data-disabled={disabled ? '' : undefined}
      data-fill-field={fill ? '' : undefined}
      data-invalid={control.invalid ? '' : undefined}
      data-testid="rich-text-input-root"
      onBlur={handleBlur}
      onFocus={handleFocus}
      style={
        {
          '--rich-text-input-rows': rows,
        } as React.CSSProperties
      }
    >
      <Suspense fallback={<RichTextInputSkeleton />}>
        {isHydrated ? (
          <Editor
            ariaLabel={ariaLabel}
            autoFocus={autoFocus}
            describedBy={control.describedBy}
            disabled={disabled}
            id={explicitId}
            invalid={control.invalid}
            labelledBy={ariaLabel ? undefined : control.labelledBy}
            lang={lang}
            onChange={handleChange}
            placeholder={placeholder}
            readOnly={readOnly}
            ref={ref}
            required={required}
            size={size}
            testId={testId}
            value={current ?? ''}
          />
        ) : (
          <RichTextInputSkeleton />
        )}
      </Suspense>
      {name === undefined ? null : (
        <input
          disabled={disabled}
          name={name}
          type="hidden"
          value={current ?? ''}
        />
      )}
    </div>
  )
}

export { RichTextInput }

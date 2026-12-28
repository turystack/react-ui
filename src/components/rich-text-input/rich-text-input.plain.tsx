import { styles } from './rich-text-input.shared'
import type { RichTextInputSurfaceProps } from './rich-text-input.surface'

/**
 * The field when the editor could not be loaded: the same Markdown in a plain
 * text area. Less comfortable, and nobody is kept from writing.
 */
export function RichTextInputPlain({
  ariaLabel,
  autoFocus,
  describedBy,
  disabled,
  id,
  invalid,
  labelledBy,
  lang,
  onChange,
  placeholder,
  readOnly,
  ref,
  required,
  size,
  testId,
  value,
}: RichTextInputSurfaceProps) {
  const { area, content } = styles({ size })
  const given = {
    autoFocus,
    disabled,
    id,
    lang,
    placeholder,
    readOnly,
    required,
  }

  return (
    <div className={area()}>
      <textarea
        aria-describedby={describedBy}
        aria-invalid={invalid}
        aria-label={ariaLabel}
        aria-labelledby={labelledBy}
        className={content({ className: 'field-sizing-content resize-none' })}
        data-testid={testId}
        onChange={(event) =>
          onChange(event.target.value === '' ? null : event.target.value)
        }
        ref={ref as React.Ref<HTMLTextAreaElement>}
        value={value}
        {...given}
      />
    </div>
  )
}

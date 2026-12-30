import { useCallback, useState } from 'react'
import { tv } from 'tailwind-variants'
import { useComponentDefaults } from '@/components/component-defaults-provider'
import {
  fieldInset,
  floatingLabelStyle,
  multilineFloating,
  sectionInset,
  useFormFieldControl,
} from '@/components/form/form.context'
import { axes } from '@/support/utils'

import type { TextareaProps } from './textarea.types'

const DEFAULT_SECTION_WIDTH = 36

/** The shortest a textarea stands (`min-h-16`), and its counter's line. */
const MIN_HEIGHT = '4rem'
const COUNTER_ROOM = '1.5rem'

/**
 * What is left above and below a floated label and one line of text in the
 * shortest textarea: the two read as one block in the middle of it, like a
 * one-line field's.
 */
const FLOATING_PADDING = `((${MIN_HEIGHT} - 2px - var(--field-label-line) - var(--field-value-line)) / 2)`

/** What the size's `py` takes, above and below together. */
const VERTICAL_PADDING = {
  lg: '1rem',
  md: '1rem',
  sm: '0.5rem',
}

const textarea = tv({
  defaultVariants: {
    floating: false,
    resting: false,
    size: 'md',
  },
  slots: {
    counter:
      'textarea-counter pointer-events-none absolute right-2.5 bottom-2 text-muted-foreground text-xs',
    field: [
      'textarea-field field-sizing-content min-h-16 w-full min-w-0 resize-none rounded-lg border border-input bg-transparent',
      'outline-none transition-colors',
      'placeholder:text-muted-foreground',
      'focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50',
      'disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50',
      'aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20',
      'dark:bg-input/30 dark:disabled:bg-input/80',
      'dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40',
    ],
    root: 'textarea-root relative flex w-full',
    section:
      'textarea-section pointer-events-none absolute top-3 flex items-center text-muted-foreground',
  },
  variants: {
    size: {
      lg: {
        field: 'px-(--field-inset-lg) py-2 text-base md:text-sm',
      },
      md: {
        field: 'px-(--field-inset-md) py-2 text-base md:text-sm',
      },
      sm: {
        field: 'px-(--field-inset-sm) py-1 text-sm',
      },
    },
    // Last, so it wins over the size's padding. The floated label sits one
    // padding below the top border and the first line starts right under it;
    // the padding itself comes with the label's geometry. A sm textarea never
    // floats.
    floating: {
      false: {},
      true: {
        field:
          'pt-[calc(var(--textarea-floating-padding)+var(--field-label-line))] pb-(--textarea-floating-padding) leading-(--field-value-line)',
        // A section stands on the first line, beside the value, not on the
        // label above it.
        section:
          'top-[calc(1px+var(--textarea-floating-padding)+var(--field-label-line))] h-(--field-value-line)',
      },
    },
    // At rest the label is in the middle of the box, and so is what stands
    // beside it.
    resting: {
      false: {},
      true: {
        section: 'top-(--floating-label-resting-top)',
      },
    },
  },
})

function Textarea(
  textareaProperties: TextareaProps & React.RefAttributes<HTMLTextAreaElement>,
) {
  const {
    size,
    value,
    defaultValue,
    leftSection,
    rightSection,
    ariaLabel,
    onChange,
    maxLength,
    placeholder,
    rows,
    id: explicitId,
    'aria-describedby': explicitDescribedBy,
    'aria-invalid': explicitInvalid,
    ...properties
  } = useComponentDefaults('Textarea', textareaProperties)
  const hasCounter = maxLength != null

  const [typedLength, setTypedLength] = useState(
    () => (defaultValue ?? '').length,
  )

  const handleChange = useCallback(
    (event: React.ChangeEvent<HTMLTextAreaElement>) => {
      setTypedLength(event.target.value.length)
      onChange?.(event.target.value === '' ? null : event.target.value)
    },
    [onChange],
  )

  const currentLength = value !== undefined ? (value ?? '').length : typedLength
  const hasLeft = Boolean(leftSection)
  // Form.Field's id, description/error ids and error state, unless given; a
  // floating label rests on its first line, after a left section.
  const control = useFormFieldControl(
    {
      describedBy: explicitDescribedBy,
      id: explicitId,
      invalid: explicitInvalid,
    },
    {
      floating: {
        filled: currentLength > 0,
        multiline: true,
        size: size ?? 'md',
      },
    },
  )

  const hasRight = Boolean(rightSection)

  const { counter, field, root, section } = textarea({
    floating: control.labelFloating,
    resting: control.labelFloating && control.labelResting,
    size,
  })

  const rootStyle = control.labelFloating
    ? ({
        ...floatingLabelStyle(
          multilineFloating({
            end: hasRight
              ? sectionInset(DEFAULT_SECTION_WIDTH)
              : fieldInset(size),
            padding: FLOATING_PADDING,
            room: hasCounter
              ? `(${COUNTER_ROOM} - ${FLOATING_PADDING})`
              : undefined,
            start: hasLeft
              ? sectionInset(DEFAULT_SECTION_WIDTH)
              : fieldInset(size),
          }),
        ),
        '--textarea-floating-padding': `calc(${FLOATING_PADDING})`,
      } as React.CSSProperties)
    : undefined

  // The field grows with its content, which leaves the native `rows` without
  // effect: the lines asked for are its least height.
  const fieldStyle: React.CSSProperties = {
    ...(rows === undefined
      ? {}
      : {
          minHeight: `max(4rem, calc(${rows} * 1lh + ${
            control.labelFloating
              ? `2 * var(--textarea-floating-padding) + var(--field-label-line)`
              : VERTICAL_PADDING[size ?? 'md']
          } + 2px))`,
        }),
    ...(hasLeft
      ? {
          paddingLeft: DEFAULT_SECTION_WIDTH,
        }
      : {}),
    ...(hasRight
      ? {
          paddingRight: DEFAULT_SECTION_WIDTH,
        }
      : {}),
    ...(hasCounter
      ? {
          paddingBottom: COUNTER_ROOM,
        }
      : {}),
  }

  const controlledProps =
    value !== undefined
      ? {
          value: value ?? '',
        }
      : {
          defaultValue: defaultValue ?? undefined,
        }

  return (
    <div
      className={root()}
      {...axes(textarea, {
        size,
      })}
      data-label-floating={control.labelFloating ? '' : undefined}
      data-testid="textarea-root"
      style={rootStyle}
    >
      {hasLeft && (
        <span
          className={section({
            className: 'left-0 justify-center',
          })}
          data-testid="textarea-section-left"
          style={{
            width: DEFAULT_SECTION_WIDTH,
          }}
        >
          {leftSection}
        </span>
      )}
      <textarea
        aria-describedby={control.describedBy}
        aria-invalid={control.invalid}
        aria-label={ariaLabel}
        data-slot="textarea"
        data-testid="textarea-field"
        id={control.id}
        rows={rows}
        maxLength={maxLength}
        onChange={handleChange}
        // Always present, so `:placeholder-shown` tells an empty field apart
        // in every theme. A resting floating label stands in for it.
        placeholder={control.labelResting ? '' : (placeholder ?? '')}
        {...controlledProps}
        {...properties}
        // After the spread: the field's look is its own, whatever arrives at
        // runtime (PROP-1).
        className={field()}
        style={fieldStyle}
      />
      {hasRight && (
        <span
          className={section({
            className: 'pointer-events-auto right-0 justify-center',
          })}
          data-testid="textarea-section-right"
          style={{
            width: DEFAULT_SECTION_WIDTH,
          }}
        >
          {rightSection}
        </span>
      )}
      {hasCounter && (
        <span className={counter()} data-testid="textarea-counter">
          {currentLength}/{maxLength}
        </span>
      )}
      {control.floatingLabel}
    </div>
  )
}

export { Textarea }

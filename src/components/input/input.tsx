import { useDebounceCallback } from '@turystack/react-hooks'
import { forwardRef, useCallback, useRef, useState } from 'react'

import { useComponentDefaults } from '@/components/component-defaults-provider'
import {
  fieldInset,
  floatingLabelStyle,
  oneLineFloating,
  sectionInset,
  useFormFieldControl,
} from '@/components/form/form.context'
import { Loader } from '@/components/loader'
import { axes } from '@/support/utils'

import {
  DEBOUNCE_MILLISECONDS,
  DEFAULT_SECTION_WIDTH,
  type InputComposition,
  inputShared,
} from './input.shared'
import type { InputProps } from './input.types'

/**
 * The implementation reads the public contract plus `InputComposition`; the
 * exported `Input` is narrowed back to `InputProps`, so only this package's
 * own composers (through `ComposedInput`) can reach the internal props.
 */
const InputImpl = forwardRef<HTMLInputElement, InputProps & InputComposition>(
  function Input(properties, ref) {
    const {
      ariaLabel,
      size,
      variant,
      value,
      defaultValue,
      leftSection,
      leftSectionWidth = DEFAULT_SECTION_WIDTH,
      rightSection,
      rightSectionWidth = DEFAULT_SECTION_WIDTH,
      loading,
      debounce,
      disabled,
      rootClass,
      fieldClass,
      labelPinned,
      onChange,
      placeholder,
      type = 'text',
      id: explicitId,
      'aria-describedby': explicitDescribedBy,
      'aria-invalid': explicitInvalid,
      ...nativeProperties
    } = useComponentDefaults('Input', properties)

    /*
     * Whether the field holds text, for a floating label: the controlled
     * value (or the draft typed ahead of it), else what the person typed.
     */
    const [typedFilled, setTypedFilled] = useState(
      () => (defaultValue ?? '') !== '',
    )

    const emitDebounced = useDebounceCallback((emitted: string | null) => {
      lastEmitted.current = emitted
      onChange?.(emitted)
    }, DEBOUNCE_MILLISECONDS)

    /*
     * A controlled, debounced field types into a draft. The parent's `value`
     * only changes once the debounce fires, so rendering it directly reverted
     * every keystroke typed in between. The draft follows `value` when the
     * parent changes it for its own reasons (a reset, a chip), and ignores the
     * echo of what this field just emitted — adopting the echo would drop
     * whatever was typed after it.
     */
    const draftable = debounce && value !== undefined
    const lastEmitted = useRef<string | null | undefined>(value)
    const [draft, setDraft] = useState(value ?? '')
    const [previousValue, setPreviousValue] = useState(value)
    if (value !== previousValue) {
      setPreviousValue(value)
      if (value !== lastEmitted.current) {
        lastEmitted.current = value
        setDraft(value ?? '')
      }
    }

    const handleChange = useCallback(
      (event: React.ChangeEvent<HTMLInputElement>) => {
        setTypedFilled(event.target.value !== '')
        if (!onChange) {
          return
        }
        const nextValue = event.target.value === '' ? null : event.target.value
        if (draftable) {
          setDraft(event.target.value)
        }
        if (!debounce) {
          onChange(nextValue)
          return
        }
        emitDebounced(nextValue)
      },
      [onChange, debounce, draftable, emitDebounced],
    )

    const effectiveRight = loading ? <Loader size="sm" /> : rightSection
    const hasLeft = Boolean(leftSection)
    const hasRight = Boolean(effectiveRight)

    const filled = draftable
      ? draft !== ''
      : value !== undefined
        ? (value ?? '') !== ''
        : typedFilled
    // Form.Field's id, description/error ids and error state, unless given.
    // A composer's piece (a country, a type menu, a calendar) keeps a floating
    // label up; a left section does not — the label rests after it.
    const control = useFormFieldControl(
      {
        describedBy: explicitDescribedBy,
        id: explicitId,
        invalid: explicitInvalid,
      },
      {
        floating: {
          filled: filled || labelPinned === true,
          size: size ?? 'md',
        },
      },
    )

    const { root, field, section } = inputShared({
      floating: control.labelFloating,
      size,
      variant,
    })

    // The label starts where the text starts — after a left section — and
    // its lane stops before a right one.
    const rootStyle = control.labelFloating
      ? floatingLabelStyle(
          oneLineFloating({
            end: hasRight ? sectionInset(rightSectionWidth) : fieldInset(size),
            size,
            start: hasLeft ? sectionInset(leftSectionWidth) : fieldInset(size),
          }),
        )
      : undefined

    const fieldStyle: React.CSSProperties = {
      ...(hasLeft
        ? {
            paddingLeft: leftSectionWidth,
          }
        : {}),
      ...(hasRight
        ? {
            paddingRight: rightSectionWidth,
          }
        : {}),
    }

    const controlledProps = draftable
      ? {
          value: draft,
        }
      : value !== undefined
        ? {
            value: value ?? '',
          }
        : {
            defaultValue: defaultValue ?? undefined,
          }

    return (
      <div
        className={root({
          className: rootClass,
        })}
        {...axes(inputShared, {
          size,
          variant,
        })}
        data-label-floating={control.labelFloating ? '' : undefined}
        data-testid="input-root"
        style={rootStyle}
      >
        {hasLeft && (
          <span
            className={section({
              className: 'left-0 justify-center',
            })}
            data-testid="input-section-left"
            style={{
              width: leftSectionWidth,
            }}
          >
            {leftSection}
          </span>
        )}
        <input
          aria-busy={loading || undefined}
          aria-describedby={control.describedBy}
          aria-invalid={control.invalid}
          aria-label={ariaLabel}
          data-slot="input"
          data-testid="input-field"
          disabled={disabled || loading}
          id={control.id}
          onChange={handleChange}
          // Always present, so `:placeholder-shown` tells an empty field apart
          // in every theme. A resting floating label stands in for it.
          placeholder={control.labelResting ? '' : (placeholder ?? '')}
          ref={ref}
          type={type}
          {...controlledProps}
          {...nativeProperties}
          // After the spread: the field's look is its own, whatever arrives at
          // runtime (PROP-1).
          className={field({
            className: fieldClass,
          })}
          style={fieldStyle}
        />
        {hasRight && (
          <span
            className={section({
              className: 'pointer-events-auto right-0 justify-center',
            })}
            data-testid="input-section-right"
            style={{
              width: rightSectionWidth,
            }}
          >
            {effectiveRight}
          </span>
        )}
        {control.floatingLabel}
      </div>
    )
  },
)

const Input = InputImpl as React.ForwardRefExoticComponent<
  InputProps & React.RefAttributes<HTMLInputElement>
>

export { Input }

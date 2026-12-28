import { useState } from 'react'
import { IMaskInput } from 'react-imask'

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

import { DEFAULT_SECTION_WIDTH, inputShared } from '../input/input.shared'
import type { MaskInputComposition } from './mask-input.composed'
import type { MaskInputProps } from './mask-input.types'

/**
 * The implementation reads the public contract plus `MaskInputComposition`;
 * the exported `MaskInput` is narrowed back to `MaskInputProps`, so only this
 * package's composers (through `ComposedMaskInput`) reach the internal prop.
 */
function MaskInputImpl(maskProperties: MaskInputProps & MaskInputComposition) {
  // A MaskInput paints Input's field, so it follows Input's defaults.
  const {
    mask,
    size,
    variant,
    value,
    defaultValue,
    disabled,
    leftSection,
    leftSectionWidth = DEFAULT_SECTION_WIDTH,
    rightSection,
    rightSectionWidth = DEFAULT_SECTION_WIDTH,
    loading,
    ariaLabel,
    fieldClass,
    labelPinned,
    onChange,
    placeholder,
    'data-testid': testId = 'mask-input-field',
    id: explicitId,
    'aria-describedby': explicitDescribedBy,
    'aria-invalid': explicitInvalid,
    ...properties
  } = useComponentDefaults('Input', maskProperties)
  const effectiveRight = loading ? <Loader size="sm" /> : rightSection
  const hasLeft = Boolean(leftSection)
  const hasRight = Boolean(effectiveRight)

  // Whether the field holds text, for a floating label.
  const [typedFilled, setTypedFilled] = useState(
    () => (defaultValue ?? '') !== '',
  )
  const filled = value !== undefined ? (value ?? '') !== '' : typedFilled
  // Form.Field's id, description/error ids and error state, unless given. A
  // composer's piece (a document type) keeps a floating label up; a left
  // section does not — the label rests after it.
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

  const rootStyle = control.labelFloating
    ? floatingLabelStyle(
        oneLineFloating({
          end: hasRight ? sectionInset(rightSectionWidth) : fieldInset(size),
          size,
          start: hasLeft ? sectionInset(leftSectionWidth) : fieldInset(size),
        }),
      )
    : undefined

  const maskIsList = Array.isArray(mask)
  const maskOptions = maskIsList
    ? mask.map((pattern) => ({
        mask: pattern,
      }))
    : mask

  /**
   * IMaskInput seeds the mask from `defaultValue` only while no `value` key
   * reaches it at all: a `value` of `undefined` still counts as controlled and
   * overwrites the field, so the two have to be mutually exclusive here.
   */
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
      {...axes(inputShared, {
        size,
        variant,
      })}
      data-label-floating={control.labelFloating ? '' : undefined}
      data-testid="mask-input-root"
      style={rootStyle}
    >
      {hasLeft && (
        <span
          className={section({
            className: 'pointer-events-auto left-0 justify-center',
          })}
          data-testid="mask-input-section-left"
          style={{
            width: leftSectionWidth,
          }}
        >
          {leftSection}
        </span>
      )}
      <IMaskInput
        {...(properties as object)}
        aria-busy={loading || undefined}
        aria-describedby={control.describedBy}
        aria-invalid={control.invalid}
        aria-label={ariaLabel}
        className={field({
          className: fieldClass,
        })}
        data-testid={testId}
        disabled={disabled || loading}
        id={control.id}
        mask={maskOptions as string}
        onAccept={(accepted: string) => {
          setTypedFilled(accepted !== '')
          onChange?.(accepted === '' ? null : accepted)
        }}
        // A resting floating label stands in for the placeholder.
        placeholder={control.labelResting ? undefined : placeholder}
        style={{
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
        }}
        {...controlledProps}
      />
      {hasRight && (
        <span
          className={section({
            className: 'right-0 justify-center',
          })}
          data-testid="mask-input-section-right"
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
}

const MaskInput = MaskInputImpl as (
  properties: MaskInputProps,
) => React.JSX.Element

export { MaskInput }

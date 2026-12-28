import { useRef, useState } from 'react'
import { tv } from 'tailwind-variants'
import { Badge } from '@/components/badge'
import { useComponentDefaults } from '@/components/component-defaults-provider'
import {
  FIELD_BORDER,
  floatingLabelStyle,
  oneLineFloating,
  useFormFieldControl,
} from '@/components/form/form.context'
import { Loader } from '@/components/loader'
import { X } from '@/internal/icons'
import { axes } from '@/support/utils'

import { DEFAULT_SECTION_WIDTH } from '../input/input.shared'
import type { TagsInputProps } from './tags-input.types'

/**
 * Where the text starts or stops, from the root's padding edge — the root
 * draws the border itself, so a label it hosts is placed inside it: the
 * inset, or the width a section reserves.
 */
function textInset(size: 'sm' | 'md' | 'lg', sectionWidth?: number): string {
  return sectionWidth === undefined
    ? `var(--field-inset-${size})`
    : `${sectionWidth}px`
}

const tagsInput = tv({
  defaultVariants: {
    floating: false,
    size: 'md',
    variant: 'default',
  },
  slots: {
    field:
      'tags-input-field min-w-20 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground',
    root: [
      'tags-input-root relative flex w-full flex-wrap items-center gap-1.5',
      'rounded-lg border border-input py-1.5',
      'bg-transparent transition-colors',
      'focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50',
      'has-disabled:pointer-events-none has-disabled:bg-input/50 has-disabled:opacity-50',
      'dark:bg-input/30 dark:has-disabled:bg-input/80',
    ],
    // Laid over the root's edge on the width it reserves, as an Input's
    // section is: centred in the box however many lines of tags it holds.
    section:
      'tags-input-section pointer-events-none absolute top-1/2 flex -translate-y-1/2 items-center justify-center overflow-hidden text-muted-foreground',
  },
  variants: {
    size: {
      lg: {
        root: 'min-h-(--field-height-lg) px-(--field-inset-lg)',
      },
      md: {
        root: 'min-h-(--field-height-md) px-(--field-inset-md)',
      },
      sm: {
        root: 'min-h-(--field-height-sm) px-(--field-inset-sm)',
      },
    },
    variant: {
      default: {},
      ghost: {
        root: 'border-transparent bg-transparent focus-within:border-transparent has-disabled:bg-transparent dark:bg-transparent dark:has-disabled:bg-transparent',
      },
    },
    // Last, so it wins over the root's padding. The tags and the text line up
    // under the floating label's line.
    floating: {
      false: {},
      true: {
        field: 'leading-(--field-value-line)',
        root: 'pt-(--field-label-line) pb-0',
      },
    },
  },
})

function TagsInput(tagsProperties: TagsInputProps) {
  // The field paints like an Input, so it follows Input's defaults.
  const {
    value: controlledValue,
    defaultValue = [],
    maxTags,
    allowDuplicates = false,
    onChange,
    onReject,
    onKeyDown,
    placeholder,
    disabled,
    loading,
    leftSection,
    leftSectionWidth = DEFAULT_SECTION_WIDTH,
    rightSection,
    rightSectionWidth = DEFAULT_SECTION_WIDTH,
    ariaLabel,
    size,
    variant,
    'data-testid': testId = 'tags-input-field',
    id: explicitId,
    'aria-describedby': explicitDescribedBy,
    'aria-invalid': explicitInvalid,
    ...properties
  } = useComponentDefaults('Input', tagsProperties)
  const [internalValue, setInternalValue] = useState<string[]>(defaultValue)
  const isControlled = controlledValue !== undefined
  const tags = isControlled ? controlledValue : internalValue
  const hasLeft = Boolean(leftSection)
  // Text typed and not yet a tag, for a floating label.
  const [typedFilled, setTypedFilled] = useState(false)
  // Form.Field's id, description/error ids and error state, unless given. A
  // tag or typed text keeps a floating label up; with a left section it
  // rests after it.
  const control = useFormFieldControl(
    {
      describedBy: explicitDescribedBy,
      id: explicitId,
      invalid: explicitInvalid,
    },
    {
      floating: {
        filled: tags.length > 0 || typedFilled,
        size: size ?? 'md',
      },
    },
  )
  const inputRef = useRef<HTMLInputElement>(null)
  const { root, field, section } = tagsInput({
    floating: control.labelFloating,
    size,
    variant,
  })

  const effectiveRight = loading ? <Loader size="sm" /> : rightSection
  const hasRight = Boolean(effectiveRight)
  const resolvedSize = size ?? 'md'

  const floatingStyle = control.labelFloating
    ? floatingLabelStyle(
        oneLineFloating({
          end: textInset(
            resolvedSize,
            hasRight ? rightSectionWidth : undefined,
          ),
          offset: FIELD_BORDER,
          size: resolvedSize,
          start: textInset(
            resolvedSize,
            hasLeft ? leftSectionWidth : undefined,
          ),
        }),
      )
    : undefined
  const rootStyle = {
    ...floatingStyle,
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

  const updateTags = (next: string[]) => {
    if (!isControlled) {
      setInternalValue(next)
    }
    onChange?.(next)
  }

  const addTag = (raw: string) => {
    const tag = raw.trim()
    if (!tag) {
      return true
    }
    if (!allowDuplicates) {
      const alreadyTagged = tags.includes(tag)
      if (alreadyTagged) {
        onReject?.(tag, 'duplicate')
        return false
      }
    }
    if (maxTags !== undefined && tags.length >= maxTags) {
      onReject?.(tag, 'max-tags')
      return false
    }
    updateTags([...tags, tag])
    return true
  }

  const removeTag = (index: number) => {
    updateTags(tags.filter((_, tagIndex) => tagIndex !== index))
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event)
    if (event.key === 'Enter') {
      event.preventDefault()
      // A refused entry keeps its text so the person typing sees that nothing
      // was taken, instead of watching the field empty itself for no reason.
      const added = addTag(event.currentTarget.value)
      if (added) {
        event.currentTarget.value = ''
        setTypedFilled(false)
      }
    } else if (
      event.key === 'Backspace' &&
      event.currentTarget.value === '' &&
      tags.length > 0
    ) {
      removeTag(tags.length - 1)
    }
  }

  return (
    <div
      className={root()}
      {...axes(tagsInput, {
        size,
        variant,
      })}
      data-label-floating={control.labelFloating ? '' : undefined}
      data-testid="tags-input-root"
      onClick={() => {
        inputRef.current?.focus()
      }}
      style={rootStyle}
    >
      {hasLeft && (
        <span
          className={section({
            className: 'left-0',
          })}
          data-testid="tags-input-section-left"
          style={{
            width: leftSectionWidth,
          }}
        >
          {leftSection}
        </span>
      )}
      {tags.map((tag, tagIndex) => (
        <Badge
          key={`${tag}-${tagIndex}`}
          onClick={(event) => {
            event.stopPropagation()
            removeTag(tagIndex)
          }}
          variant="secondary"
        >
          <span className="tags-input-tag flex items-center gap-1">
            {tag}
            <X size={12} />
          </span>
        </Badge>
      ))}
      <input
        {...properties}
        aria-busy={loading || undefined}
        aria-describedby={control.describedBy}
        aria-invalid={control.invalid}
        aria-label={ariaLabel}
        className={field()}
        data-testid={testId}
        disabled={disabled || loading}
        id={control.id}
        onChange={(event) => setTypedFilled(event.target.value !== '')}
        onKeyDown={handleKeyDown}
        // A resting floating label stands in for the placeholder.
        placeholder={
          tags.length === 0 && !control.labelResting ? placeholder : undefined
        }
        ref={inputRef}
      />
      {hasRight && (
        <span
          className={section({
            className: 'pointer-events-auto right-0',
          })}
          data-testid="tags-input-section-right"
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

export { TagsInput }

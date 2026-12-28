import {
  type ChangeEvent,
  type ClipboardEvent,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type Ref,
  useEffect,
  useRef,
  useState,
} from 'react'
import { useComponentDefaults } from '@/components/component-defaults-provider'
import {
  fieldInset,
  floatingLabelStyle,
  oneLineFloating,
  sectionInset,
  useFormFieldControl,
} from '@/components/form/form.context'
import { Loader } from '@/components/loader'
import { useTuryMessages } from '@/components/tury-messages-provider'
import { Clock } from '@/internal/icons'
import { axes, cn } from '@/support/utils'

import { DEFAULT_SECTION_WIDTH, inputShared } from '../input/input.shared'
import type { TimeInputComposition } from './time-input.composed'
import type { TimeInputProps } from './time-input.types'
import {
  clampTime,
  formatTime,
  parsePaste,
  parseTime,
  type TimeParts,
} from './time-input.utils'

/** A segment's inline padding (`px-0.5`): the digits start this far in. */
const SEGMENT_INSET = '0.125rem'

const HH_MAX = 23
const MM_MAX = 59
const SS_MAX = 59

function pad(unit: number): string {
  return String(unit).padStart(2, '0')
}

type SpinSegmentProps = {
  ariaLabel?: string
  className?: string
  disabled?: boolean
  max: number
  min: number
  onNextInput?: () => void
  onPreviousInput?: () => void
  onValueChange: (value: number | null) => void
  placeholder: string
  readOnly?: boolean
  ref?: Ref<HTMLInputElement>
  tabIndex?: number
  value: number | null
}

/**
 * Single time segment — adapted from Mantine's SpinInput. Auto-advances when
 * the typed digit cannot extend into a valid 2-digit value (clamped > maxDigit)
 * or when leading zeros fill the slot ("00").
 */
function SpinSegment({
  ariaLabel,
  className,
  disabled,
  max,
  min,
  onNextInput,
  onPreviousInput,
  onValueChange,
  placeholder,
  readOnly,
  ref,
  tabIndex,
  value,
}: SpinSegmentProps) {
  const maxDigit = Number(String(max)[0])

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    if (readOnly) {
      return
    }
    const raw = event.currentTarget.value
    const digits = raw.replace(/\D/g, '')
    if (digits === '') {
      onValueChange(null)
      return
    }
    const parsed = Number.parseInt(digits, 10)
    const clamped = Math.max(min, Math.min(parsed, max))
    onValueChange(clamped)
    const startsWithDoubleZero = digits.startsWith('00')
    if (clamped > maxDigit || startsWithDoubleZero) {
      onNextInput?.()
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (readOnly) {
      return
    }

    if ((event.key === '0' || event.key === 'Num0') && value === 0) {
      event.preventDefault()
      onNextInput?.()
      return
    }

    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault()
      if (value !== null) {
        onValueChange(null)
      } else {
        onPreviousInput?.()
      }
      return
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault()
      onNextInput?.()
      return
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      onPreviousInput?.()
      return
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault()
      const next =
        value === null ? min : Math.max(min, Math.min(value + 1, max))
      onValueChange(next)
      return
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      const next =
        value === null ? max : Math.max(min, Math.min(value - 1, max))
      onValueChange(next)
      return
    }
  }

  return (
    <input
      aria-label={ariaLabel}
      aria-valuemax={max}
      aria-valuemin={min}
      aria-valuenow={value === null ? 0 : value}
      className={className}
      data-empty={value === null || undefined}
      disabled={disabled}
      inputMode="numeric"
      onChange={handleChange}
      onClick={(event) => {
        event.stopPropagation()
        event.currentTarget.select()
      }}
      onFocus={(event) => {
        event.currentTarget.select()
      }}
      onKeyDown={handleKeyDown}
      onMouseDown={(event) => {
        event.stopPropagation()
      }}
      placeholder={placeholder}
      readOnly={readOnly}
      ref={ref}
      role="spinbutton"
      tabIndex={tabIndex}
      type="text"
      value={value === null ? '' : pad(value)}
    />
  )
}

/**
 * The implementation reads the public contract plus `TimeInputComposition`;
 * the exported `TimeInput` is narrowed back to `TimeInputProps`, so only this
 * package's composers (through `ComposedTimeInput`) reach the internal prop.
 */
function TimeInputImpl(timeProperties: TimeInputProps & TimeInputComposition) {
  // The segments paint Input's field, so they follow Input's defaults.
  const {
    size,
    variant,
    value,
    defaultValue,
    leftSection,
    leftSectionWidth = DEFAULT_SECTION_WIDTH,
    rightSection,
    rightSectionWidth = DEFAULT_SECTION_WIDTH,
    loading,
    ariaLabel,
    fieldClass,
    onChange,
    withSeconds = false,
    minTime,
    maxTime,
    disabled,
    readOnly,
    onFocus,
    onBlur,
    onKeyDown,
    onClick,
    placeholder,
    'data-testid': testId = 'time-input-field',
    'aria-describedby': explicitDescribedBy,
    'aria-invalid': explicitInvalid,
    ...properties
  } = useComponentDefaults('Input', timeProperties)
  const labels = useTuryMessages()
  // A group of segments is not labelable: Form.Field names it through
  // aria-labelledby, and hands it its description/error ids and error state.
  // Its segments always show (`--:--`), so a floating label stays up.
  const control = useFormFieldControl(
    {
      describedBy: explicitDescribedBy,
      invalid: explicitInvalid,
    },
    {
      floating: {
        filled: true,
        size: size ?? 'md',
      },
      labelable: false,
    },
  )
  const isControlled = value !== undefined
  const initial = parseTime(value ?? defaultValue ?? null, withSeconds)
  const [hours, setHours] = useState<number | null>(initial.hours)
  const [minutes, setMinutes] = useState<number | null>(initial.minutes)
  const [seconds, setSeconds] = useState<number | null>(initial.seconds)

  const hoursRef = useRef<HTMLInputElement>(null)
  const minutesRef = useRef<HTMLInputElement>(null)
  const secondsRef = useRef<HTMLInputElement>(null)
  const containsFocus = useRef(false)

  const shownTime = formatTime(
    {
      hours,
      minutes,
      seconds,
    },
    withSeconds,
  )

  // A controlled parent that refuses an edit re-renders with the value it
  // still wants, which is often the value it already had. Comparing against
  // what the segments currently show — instead of against the previous
  // `value` — is what lets that refusal pull the field back.
  useEffect(() => {
    if (!isControlled) {
      return
    }
    const external = value ?? null
    if (external === shownTime) {
      return
    }
    const parts = parseTime(external, withSeconds)
    setHours(parts.hours)
    setMinutes(parts.minutes)
    setSeconds(parts.seconds)
  }, [isControlled, shownTime, value, withSeconds])

  function emit(parts: TimeParts) {
    const formatted = formatTime(parts, withSeconds)
    onChange?.(formatted)
  }

  function makeHandler(field: 'hours' | 'minutes' | 'seconds') {
    return (segmentValue: number | null) => {
      if (field === 'hours') {
        setHours(segmentValue)
      }
      if (field === 'minutes') {
        setMinutes(segmentValue)
      }
      if (field === 'seconds') {
        setSeconds(segmentValue)
      }
      emit({
        hours: field === 'hours' ? segmentValue : hours,
        minutes: field === 'minutes' ? segmentValue : minutes,
        seconds: field === 'seconds' ? segmentValue : seconds,
      })
    }
  }

  function focusField(field: 'hours' | 'minutes' | 'seconds') {
    if (field === 'hours') {
      hoursRef.current?.focus()
    }
    if (field === 'minutes') {
      minutesRef.current?.focus()
    }
    if (field === 'seconds') {
      secondsRef.current?.focus()
    }
  }

  function handleGroupFocus(event: FocusEvent<HTMLFieldSetElement>) {
    if (containsFocus.current) {
      return
    }
    containsFocus.current = true
    onFocus?.(event as unknown as FocusEvent<HTMLInputElement>)
  }

  function handleGroupBlur(event: FocusEvent<HTMLFieldSetElement>) {
    const focusStaysInside = event.currentTarget.contains(
      event.relatedTarget as Node | null,
    )
    if (focusStaysInside) {
      return
    }
    containsFocus.current = false
    if (
      hours !== null &&
      minutes !== null &&
      (!withSeconds || seconds !== null) &&
      (minTime || maxTime)
    ) {
      const formatted = formatTime(
        {
          hours,
          minutes,
          seconds,
        },
        withSeconds,
      )
      if (formatted) {
        const clamped = clampTime(formatted, withSeconds, minTime, maxTime)
        if (clamped !== formatted) {
          const reparsed = parseTime(clamped, withSeconds)
          setHours(reparsed.hours)
          setMinutes(reparsed.minutes)
          setSeconds(reparsed.seconds)
          onChange?.(clamped)
        }
      }
    }
    onBlur?.(event as unknown as FocusEvent<HTMLInputElement>)
  }

  function handlePaste(event: ClipboardEvent<HTMLFieldSetElement>) {
    if (readOnly || disabled) {
      return
    }
    event.preventDefault()
    const text = event.clipboardData.getData('text')
    const parts = parsePaste(text, withSeconds)
    if (!parts) {
      return
    }
    setHours(parts.hours)
    setMinutes(parts.minutes)
    setSeconds(parts.seconds)
    const formatted = formatTime(parts, withSeconds)
    if (formatted) {
      const clamped =
        minTime || maxTime
          ? clampTime(formatted, withSeconds, minTime, maxTime)
          : formatted
      onChange?.(clamped)
    }
  }

  const handleGroupClick = onClick
    ? (event: MouseEvent<HTMLFieldSetElement>) =>
        onClick(event as unknown as MouseEvent<HTMLInputElement>)
    : undefined
  const handleGroupKeyDown = onKeyDown
    ? (event: KeyboardEvent<HTMLFieldSetElement>) =>
        onKeyDown(event as unknown as KeyboardEvent<HTMLInputElement>)
    : undefined

  // "09:30" → hours "09", minutes "30": each segment shows its own part of
  // the example; a segment the example does not reach shows `--`.
  const [hoursPlaceholder, minutesPlaceholder, secondsPlaceholder] = (
    placeholder ?? ''
  )
    .split(':')
    .map((part) => {
      const trimmedPart = part.trim()
      return trimmedPart || undefined
    })

  const effectiveLeft =
    leftSection !== undefined ? leftSection : <Clock size={14} />
  const effectiveRight = loading ? <Loader size="sm" /> : rightSection
  const hasLeft = Boolean(effectiveLeft)
  const hasRight = Boolean(effectiveRight)

  const { root, field, section } = inputShared({
    floating: control.labelFloating,
    size,
    variant,
  })

  // The label starts over the first digit: past the left section (the clock)
  // and the segment's own inset.
  const rootStyle = control.labelFloating
    ? floatingLabelStyle(
        oneLineFloating({
          end: hasRight ? sectionInset(rightSectionWidth) : fieldInset(size),
          size,
          start: `calc(${hasLeft ? sectionInset(leftSectionWidth) : fieldInset(size)} + ${SEGMENT_INSET})`,
        }),
      )
    : undefined

  // Apply the shared field styling to the wrapper so that the multi-input
  // group looks like a single input. has-focus-visible lifts the
  // focus-visible ring from any child <input> to the wrapper border.
  const wrapperClass = cn(
    field({}),
    // The wrapper is a <fieldset>: min-w-0 lifts its min-content floor, m-0
    // its margin; the field styles above already set its border and padding.
    'm-0 flex min-w-0 cursor-text items-center gap-0',
    variant === 'ghost'
      ? 'has-[input:focus-visible]:border-transparent has-[input:focus-visible]:ring-3 has-[input:focus-visible]:ring-ring/50'
      : 'has-[input:focus-visible]:border-ring has-[input:focus-visible]:ring-3 has-[input:focus-visible]:ring-ring/50',
    disabled &&
      (variant === 'ghost'
        ? 'pointer-events-none cursor-not-allowed bg-transparent opacity-50 dark:bg-transparent'
        : 'pointer-events-none cursor-not-allowed bg-input/50 opacity-50 dark:bg-input/80'),
    fieldClass,
  )

  // The focused segment fills with primary color so the `--` placeholder
  // renders highlighted-looking even when empty, mirroring Mantine. Native
  // ::selection is suppressed so it doesn't double up with the focus fill,
  // and the caret is hidden because each focus selects the whole segment.
  const segmentClass = cn(
    'time-input-segment h-full w-[calc(2ch+0.25rem)] min-w-0 border-0 px-0.5 py-0 text-center',
    'bg-transparent caret-transparent tabular-nums outline-none',
    'selection:bg-transparent',
    'placeholder:text-muted-foreground placeholder:opacity-100',
    'focus:rounded-sm focus:bg-primary focus:text-primary-foreground',
    'focus:placeholder:text-primary-foreground',
    'disabled:cursor-not-allowed disabled:opacity-50',
  )

  const colonClass = 'time-input-colon select-none text-muted-foreground'

  return (
    <div
      className={root()}
      {...axes(inputShared, {
        size,
        variant,
      })}
      data-label-floating={control.labelFloating ? '' : undefined}
      data-testid="time-input-root"
      style={rootStyle}
    >
      {hasLeft && (
        <span
          className={section({
            className: 'pointer-events-auto left-0 justify-center',
          })}
          data-testid="time-input-section-left"
          style={{
            width: leftSectionWidth,
          }}
        >
          {effectiveLeft}
        </span>
      )}
      {/* The segments are one field drawn as one box: a <fieldset>, the native
          group, named by ariaLabel or the Form.Field label (no legend). */}
      <fieldset
        {...properties}
        aria-describedby={control.describedBy}
        aria-invalid={control.invalid}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabel ? undefined : control.labelledBy}
        className={wrapperClass}
        data-testid={testId}
        onBlur={handleGroupBlur}
        // The contract types these as a field's events (InputProps); here the
        // field is the group, so the group's event is what they receive, the
        // way onFocus/onBlur already are.
        onClick={handleGroupClick}
        onFocus={handleGroupFocus}
        onKeyDown={handleGroupKeyDown}
        onPaste={handlePaste}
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
      >
        <SpinSegment
          ariaLabel={labels.timeInput.hours}
          className={segmentClass}
          disabled={disabled}
          max={HH_MAX}
          min={0}
          onNextInput={() => focusField('minutes')}
          onValueChange={makeHandler('hours')}
          placeholder={hoursPlaceholder ?? '--'}
          readOnly={readOnly}
          ref={hoursRef}
          value={hours}
        />
        <span aria-hidden="true" className={colonClass}>
          :
        </span>
        <SpinSegment
          ariaLabel={labels.timeInput.minutes}
          className={segmentClass}
          disabled={disabled}
          max={MM_MAX}
          min={0}
          onNextInput={withSeconds ? () => focusField('seconds') : undefined}
          onPreviousInput={() => focusField('hours')}
          onValueChange={makeHandler('minutes')}
          placeholder={minutesPlaceholder ?? '--'}
          readOnly={readOnly}
          ref={minutesRef}
          tabIndex={-1}
          value={minutes}
        />
        {withSeconds && (
          <>
            <span aria-hidden="true" className={colonClass}>
              :
            </span>
            <SpinSegment
              ariaLabel={labels.timeInput.seconds}
              className={segmentClass}
              disabled={disabled}
              max={SS_MAX}
              min={0}
              onPreviousInput={() => focusField('minutes')}
              onValueChange={makeHandler('seconds')}
              placeholder={secondsPlaceholder ?? '--'}
              readOnly={readOnly}
              ref={secondsRef}
              tabIndex={-1}
              value={seconds}
            />
          </>
        )}
      </fieldset>
      {hasRight && (
        <span
          className={section({
            className: 'right-0 justify-center',
          })}
          data-testid="time-input-section-right"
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

const TimeInput = TimeInputImpl as (
  properties: TimeInputProps,
) => React.JSX.Element

export { TimeInput }

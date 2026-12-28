import { Switch as SwitchPrimitive } from '@base-ui/react/switch'
import { useId } from 'react'
import { tv } from 'tailwind-variants'
import { useComponentDefaults } from '@/components/component-defaults-provider'
import { useFormFieldControl } from '@/components/form/form.context'
import { ComposedLabel } from '@/components/label/label.composed'
import {
  DisabledReason,
  describedBy as joinDescribedBy,
} from '@/components/tooltip/tooltip.composed'
import { axes } from '@/support/utils'
import type { SwitchProps } from './switch.types'

const switchStyles = tv({
  defaultVariants: {
    size: 'md',
  },
  slots: {
    content: 'switch-content flex flex-col gap-0.5',
    description: 'switch-description text-muted-foreground text-sm',
    // The label is the only text that toggles the switch, so it is the only
    // text that may claim the pointer — the wrapper and the description do not.
    label: 'switch-label cursor-pointer',
    root: [
      // `grow-0!`: the DisabledReason wrapper grows its child (`*:grow`) even
      // while idle as a `contents` box, which would stretch the track across
      // the row beside the label.
      'switch-root group/switch relative inline-flex shrink-0 grow-0! cursor-pointer items-center',
      'rounded-full border border-transparent outline-none transition-all',
      'focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50',
      'data-checked:bg-primary data-unchecked:bg-input dark:data-unchecked:bg-input/80',
      'data-disabled:cursor-not-allowed data-disabled:opacity-50',
      // A disabledReason blocks without the attribute, so it stays focusable.
      'data-blocked:cursor-not-allowed data-blocked:opacity-50',
    ],
    thumb: [
      'switch-thumb pointer-events-none block rounded-full bg-background ring-0 transition-transform',
      'data-checked:translate-x-[calc(100%-2px)] data-unchecked:translate-x-0',
      'dark:data-checked:bg-primary-foreground dark:data-unchecked:bg-foreground',
    ],
    wrapper: 'switch-wrapper flex items-center gap-3',
  },
  variants: {
    bordered: {
      true: {
        wrapper: 'rounded-lg border border-input px-3 py-2.5',
      },
    },
    hasDescription: {
      true: {
        root: 'mt-px',
        wrapper: 'items-start',
      },
    },
    size: {
      lg: {
        root: 'h-5.5 w-10',
        thumb: 'size-5',
      },
      md: {
        root: 'h-4.5 w-8',
        thumb: 'size-4',
      },
      sm: {
        root: 'h-3.5 w-6',
        thumb: 'size-3',
      },
    },
  },
})

function Switch(switchProperties: SwitchProps) {
  const {
    size,
    bordered,
    description,
    label,
    value,
    checked,
    defaultChecked,
    disabled,
    disabledReason,
    onCheckedChange,
  } = useComponentDefaults('Switch', switchProperties)
  const hasDescription = Boolean(description)
  const {
    wrapper,
    root,
    thumb,
    content,
    description: descCls,
    label: labelCls,
  } = switchStyles({
    bordered,
    hasDescription,
    size,
  })

  const {
    content: labelText,
    disabled: labelDisabled,
    htmlFor,
    ...labelProps
  } = typeof label === 'string'
    ? {
        content: label,
      }
    : (label ?? {})

  const generatedId = useId()
  // In a Form.Field: without a label of its own the switch takes the field's
  // id, so the field's label names it; with one, both labels name it
  // (aria-labelledby: field label, then its own). Either way it takes the
  // field's description/error ids and error state.
  const fieldControl = useFormFieldControl(
    {
      id: htmlFor,
    },
    {
      labelable: !labelText,
    },
  )
  const controlId = fieldControl.id ?? generatedId
  const labelId = `${controlId}-label`
  const labelledBy =
    labelText && fieldControl.inField && fieldControl.labelledBy
      ? `${fieldControl.labelledBy} ${labelId}`
      : undefined
  const descriptionId = `${controlId}-description`
  const blocked = Boolean(disabledReason)
  // The reason is read first: it is why the switch cannot be flipped.
  const describedBy = (reasonId?: string) =>
    joinDescribedBy(
      reasonId,
      description ? descriptionId : undefined,
      fieldControl.describedBy,
    )
  const hasContent = Boolean(labelText || description)

  // The wrapper cannot be a <label>: Label renders one of its own, and a label
  // nested inside a label is inert — the click on the visible text never
  // reaches the control.
  return (
    <div className={wrapper()} data-testid="switch-wrapper">
      {/*
        Base UI's Switch drops a disabled switch out of the tab order, so a
        reason never uses `disabled`: the switch stays focusable, says
        aria-disabled, and every change is cancelled — click, Space, or a
        click on its label. With both set, the reason wins, as on Checkbox.
        `stable`: an uncontrolled switch keeps its state when a reason comes
        or goes.
      */}
      <DisabledReason stable reason={disabledReason}>
        {(a11y) => (
          <SwitchPrimitive.Root
            {...a11y}
            aria-describedby={describedBy(a11y['aria-describedby'])}
            aria-invalid={fieldControl.invalid}
            aria-labelledby={labelledBy}
            checked={checked}
            className={root()}
            {...axes(switchStyles, {
              size,
            })}
            data-testid="switch-root"
            defaultChecked={defaultChecked}
            disabled={disabled && !blocked}
            id={controlId}
            onCheckedChange={(nextChecked: boolean, details) => {
              if (blocked) {
                details.cancel()
                return
              }

              onCheckedChange?.(nextChecked)
            }}
            value={value}
            // Only when blocked: a disabled switch gets aria-disabled from Base UI.
            {...(blocked
              ? {
                  'aria-disabled': true,
                  'data-blocked': '',
                }
              : {})}
          >
            <SwitchPrimitive.Thumb
              className={thumb()}
              data-testid="switch-thumb"
            />
          </SwitchPrimitive.Root>
        )}
      </DisabledReason>
      {hasContent && (
        <div className={content()} data-testid="switch-content">
          {labelText && (
            <ComposedLabel
              {...labelProps}
              className={labelCls()}
              disabled={blocked || (disabled ?? labelDisabled)}
              htmlFor={controlId}
              id={labelId}
            >
              {labelText}
            </ComposedLabel>
          )}
          {description && (
            <span
              className={descCls()}
              data-testid="switch-description"
              id={descriptionId}
            >
              {description}
            </span>
          )}
        </div>
      )}
    </div>
  )
}

export { Switch }

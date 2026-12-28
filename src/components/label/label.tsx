import type { PropsWithChildren } from 'react'
import { tv } from 'tailwind-variants'
import { Tooltip } from '@/components/tooltip'
import { useTuryMessages } from '@/components/tury-messages-provider'
import { Info } from '@/internal/icons'
import { cn } from '@/support/utils'

import type { LabelInjectedProps } from './label.shared'
import type { LabelProps } from './label.types'

const label = tv({
  slots: {
    hint: 'label-hint font-normal text-muted-foreground',
    indicator: 'label-indicator text-destructive',
    root: 'label-root flex select-none items-center gap-1.5 font-medium text-sm leading-none',
    tooltipIcon: 'label-tooltip-icon text-muted-foreground',
  },
  variants: {
    disabled: {
      true: {
        root: 'pointer-events-none opacity-50',
      },
    },
  },
})

function Label(properties: PropsWithChildren<LabelProps>) {
  const {
    children,
    htmlFor,
    id,
    required,
    optional,
    disabled,
    tooltip,
    className,
    multiline,
    resting,
  } = properties as PropsWithChildren<LabelProps> & LabelInjectedProps
  const labels = useTuryMessages()
  const { root, indicator, hint, tooltipIcon } = label({
    disabled,
  })

  return (
    <label
      className={cn(root(), className)}
      data-disabled={disabled ? '' : undefined}
      data-multiline={multiline ? '' : undefined}
      data-resting={resting ? '' : undefined}
      data-testid="label-root"
      htmlFor={htmlFor}
      id={id}
    >
      {children}
      {required && (
        <span className={indicator()} data-testid="label-indicator">
          *
        </span>
      )}
      {optional && (
        <span className={hint()} data-testid="label-hint">
          {labels.common.optional}
        </span>
      )}
      {tooltip && (
        <Tooltip content={tooltip}>
          <Info
            className={tooltipIcon()}
            data-testid="label-tooltip-icon"
            size={14}
          />
        </Tooltip>
      )}
    </label>
  )
}

export { Label }

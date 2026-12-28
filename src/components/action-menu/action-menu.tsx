import { Fragment } from 'react'

import { ComposedButton } from '@/components/button/button.composed'
import { DropdownMenu } from '@/components/dropdown-menu'
import { useTuryMessages } from '@/components/tury-messages-provider'
import { MoreHorizontal } from '@/internal/icons'
import { useDeferredMenuAction } from '@/internal/menu-action'
import { axes } from '@/support/utils'

import { styles } from './action-menu.styles'

import type { ActionMenuItem, ActionMenuProps } from './action-menu.types'

/** How many actions the buttons surface shows outside the menu by default. */
const DEFAULT_MAX = 2

function ActionMenuDropdown({
  actions,
  ariaLabel,
  label,
  menuClassName,
  triggerClassName,
}: {
  actions: ActionMenuItem[]
  ariaLabel: string
  label: string
  menuClassName: string
  triggerClassName: string
}) {
  const { defer, sentinel } = useDeferredMenuAction()

  return (
    <DropdownMenu>
      <DropdownMenu.Trigger asChild>
        <ComposedButton
          ariaLabel={ariaLabel}
          className={triggerClassName}
          data-testid="action-menu-trigger"
          size="icon-sm"
          variant="ghost"
        >
          <MoreHorizontal />
        </ComposedButton>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content align="end" width="max-content">
        {sentinel}
        <div className={menuClassName} data-testid="action-menu-menu">
          <DropdownMenu.Group>
            <DropdownMenu.Label>{label}</DropdownMenu.Label>
            {actions.map((action, index) => (
              <Fragment key={action.id}>
                {action.divided && index > 0 ? (
                  <DropdownMenu.Separator />
                ) : null}
                <DropdownMenu.Item
                  disabledReason={action.disabledReason}
                  onClick={() => defer(action.onSelect)}
                  variant={action.variant ?? 'default'}
                >
                  {action.leftSection}
                  {action.label}
                </DropdownMenu.Item>
              </Fragment>
            ))}
          </DropdownMenu.Group>
        </div>
      </DropdownMenu.Content>
    </DropdownMenu>
  )
}

function ActionMenu(props: ActionMenuProps) {
  const { actions, ariaLabel } = props
  const as = props.as ?? 'dropdown'
  const labels = useTuryMessages()
  const slots = styles({
    as,
  })

  if (actions.length === 0) {
    return null
  }

  const max = as === 'buttons' ? Math.max(0, props.max ?? DEFAULT_MAX) : 0
  const shown = actions.slice(0, max)
  const folded = actions.slice(max)

  return (
    <div
      className={slots.root()}
      {...axes(styles, {
        as,
      })}
      data-testid="action-menu"
    >
      {shown.map((action) => (
        <ComposedButton
          className={slots.button()}
          data-testid={`action-menu-button-${action.id}`}
          disabledReason={action.disabledReason}
          key={action.id}
          leftSection={action.leftSection}
          onClick={action.onSelect}
          size="sm"
          variant={action.variant === 'destructive' ? 'destructive' : 'outline'}
        >
          {action.label}
        </ComposedButton>
      ))}
      {folded.length > 0 ? (
        <ActionMenuDropdown
          actions={folded}
          ariaLabel={ariaLabel ?? labels.actionMenu.more}
          label={labels.actionMenu.label}
          menuClassName={slots.menu()}
          triggerClassName={slots.trigger()}
        />
      ) : null}
    </div>
  )
}

export { ActionMenu }

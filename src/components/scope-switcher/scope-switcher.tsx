import { useControllableState } from '@turystack/react-hooks'
import { Fragment, type ReactNode, useState } from 'react'

import { Avatar } from '@/components/avatar'
import { DropdownMenu } from '@/components/dropdown-menu'
import { useSidebarIconRail } from '@/components/layout/sidebar/sidebar.context'
import { useTuryMessages } from '@/components/tury-messages-provider'
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Plus,
  Users,
} from '@/internal/icons'
import { initialsOf } from '@/internal/initials'
import { useDeferredMenuAction } from '@/internal/menu-action'
import { axes } from '@/support/utils'

import { styles } from './scope-switcher.styles'

import type {
  ScopeSwitcherGroup,
  ScopeSwitcherProps,
} from './scope-switcher.types'

/** The width of the open list: room for a name over its description line. */
const MENU_WIDTH = '18rem'

function read<T, R>(
  option: T,
  extractor: keyof T | ((value: T) => R) | undefined,
): R | undefined {
  if (extractor === undefined) {
    return undefined
  }

  return typeof extractor === 'function'
    ? extractor(option)
    : (option[extractor] as unknown as R)
}

/**
 * The workspace the session acts for, and the menu that switches it.
 *
 * A DropdownMenu whose trigger shows the scope in use and whose items are the
 * scopes the person may go to, the active one checked. Picking one is a
 * switch, so the menu closes on it: a list left open over a context that has
 * just changed would show one scope while the screen is already in another.
 */
function ScopeSwitcher<T>({
  actions = [],
  ariaLabel,
  collapsed: collapsedProp = false,
  createAction,
  defaultOpen = false,
  defaultValue = null,
  groups,
  nested = false,
  onChange,
  onOpenChange,
  open: openProp,
  optionDescription,
  optionDisabledReason,
  optionLabel,
  optionMedia,
  optionValue,
  options = [],
  placeholder,
  value,
  variant = 'card',
}: ScopeSwitcherProps<T>) {
  const labels = useTuryMessages()
  // Inside a rail that shows only its icons, the switcher folds to the strip
  // by itself: the app never has to pass the rail's state down.
  const iconRail = useSidebarIconRail()
  const collapsed = collapsedProp || iconRail
  const [open, setOpenState] = useControllableState({
    defaultValue: defaultOpen,
    onChange: onOpenChange,
    value: openProp,
  })
  // The group shown on the second screen, by its index; null is the first.
  const [shown, setShown] = useState<number | null>(null)

  // Closing always returns to the first screen for the next opening.
  function setOpen(next: boolean) {
    if (!next) {
      setShown(null)
    }

    setOpenState(next)
  }
  const [uncontrolled, setUncontrolled] = useState<string | null>(defaultValue)
  const current = value === undefined ? uncontrolled : value
  const sections: ScopeSwitcherGroup<T>[] = groups ?? [
    {
      label: '',
      options,
    },
  ]
  const everyOption = sections.flatMap((section) => section.options)
  const listsScopes = sections.some(
    (section) => section.options.length > 0 && section.listed !== false,
  )
  const keyOf = (option: T) => String(read(option, optionValue) ?? '')
  const labelOf = (option: T) => read(option, optionLabel) ?? ''
  // Nested: the first section is the outer scope (the organization), the
  // last the inner one (its location); the trigger names the outer over the
  // inner, each read from the row its section checks.
  const checkedIn = (section: ScopeSwitcherGroup<T>) => {
    const checked = section.value === undefined ? current : section.value

    return section.options.find((option) => keyOf(option) === checked)
  }
  const outer = nested && sections.length > 1 ? sections[0] : undefined
  const inner = outer ? sections[sections.length - 1] : undefined
  const selected = outer
    ? checkedIn(outer)
    : everyOption.find((option) => keyOf(option) === current)
  const innerSelected = inner ? checkedIn(inner) : undefined
  const name = selected
    ? labelOf(selected)
    : (placeholder ?? labels.scopeSwitcher.placeholder)
  const description = inner
    ? innerSelected && labelOf(innerSelected)
    : selected
      ? read(selected, optionDescription)
      : undefined
  // On the icon rail the media is the whole trigger, so with nothing chosen a
  // generic scope mark stands in rather than leaving the trigger empty.
  const media: ReactNode = selected ? (
    (read(selected, optionMedia) ?? (
      <Avatar alt="" decorative size="sm" variant="square">
        {initialsOf(name)}
      </Avatar>
    ))
  ) : collapsed ? (
    <Avatar alt="" decorative size="sm" variant="square">
      <Users size={16} />
    </Avatar>
  ) : undefined
  const slots = styles({
    collapsed,
    variant,
  })
  const { defer, sentinel } = useDeferredMenuAction()

  // A row already checked in its own section is no switch: it only closes.
  function pick(next: string, checked: string | null) {
    setOpen(false)

    if (next === checked) {
      return
    }

    const option = everyOption.find((candidate) => keyOf(candidate) === next)

    if (option === undefined) {
      return
    }

    setUncontrolled(next)
    onChange?.(next, option)
  }

  function renderSection(section: ScopeSwitcherGroup<T>, index: number) {
    const unlisted = section.options.length === 0 || section.listed === false

    if (unlisted) {
      return null
    }

    // Each section checks its own row: an organization and a
    // workspace can both be the one in use.
    const checked = section.value === undefined ? current : section.value

    return (
      <DropdownMenu.RadioGroup
        key={section.label || index}
        onValueChange={(next) => pick(next, checked)}
        value={checked ?? ''}
      >
        <DropdownMenu.Group>
          {section.label ? (
            <DropdownMenu.Label>{section.label}</DropdownMenu.Label>
          ) : null}
          {section.options.map((option) => {
            const key = keyOf(option)
            const optionDescriptionNode = read(option, optionDescription)
            const optionMediaNode = read(option, optionMedia)

            return (
              <DropdownMenu.RadioItem
                disabledReason={read(option, optionDisabledReason)}
                key={key}
                value={key}
              >
                <span className={slots.option()}>
                  {optionMediaNode === undefined ? null : (
                    // The label beside it names the row: the
                    // media's initials would only repeat it.
                    <span aria-hidden className={slots.optionMedia()}>
                      {optionMediaNode}
                    </span>
                  )}
                  <span className={slots.optionText()}>
                    <span className={slots.optionLabel()}>
                      {labelOf(option)}
                    </span>
                    {optionDescriptionNode === undefined ||
                    optionDescriptionNode === null ? null : (
                      <span className={slots.optionDescription()}>
                        {optionDescriptionNode}
                      </span>
                    )}
                  </span>
                </span>
              </DropdownMenu.RadioItem>
            )
          })}
        </DropdownMenu.Group>
      </DropdownMenu.RadioGroup>
    )
  }

  return (
    <span
      className={slots.root()}
      {...axes(styles, {
        collapsed,
        variant,
      })}
      data-testid="scope-switcher"
    >
      <DropdownMenu onOpenChange={setOpen} open={open}>
        <DropdownMenu.Trigger asChild>
          <button
            aria-label={ariaLabel ?? labels.scopeSwitcher.trigger(name)}
            className={slots.trigger()}
            data-testid="scope-switcher-trigger"
            type="button"
          >
            {media === undefined ? null : (
              <span aria-hidden className={slots.media()}>
                {media}
              </span>
            )}
            <span className={slots.text()}>
              <span className={slots.label()}>{name}</span>
              {description === undefined || description === null ? null : (
                <span className={slots.description()}>{description}</span>
              )}
            </span>
            <span aria-hidden className={slots.chevron()}>
              {variant === 'card' ? (
                <>
                  <ChevronUp />
                  <ChevronDown />
                </>
              ) : (
                <ChevronDown />
              )}
            </span>
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Content align="start" width={MENU_WIDTH}>
          {sentinel}
          <div className={slots.menu()} data-testid="scope-switcher-menu">
            {shown === null ? (
              <>
                {sections.map((section, index) =>
                  section.behind ? null : renderSection(section, index),
                )}
                {sections.map((section, index) => {
                  const behind = section.behind
                  const unlisted =
                    !behind ||
                    section.options.length === 0 ||
                    section.listed === false

                  if (unlisted) {
                    return null
                  }

                  return (
                    <Fragment key={`behind-${section.label || index}`}>
                      <DropdownMenu.Separator />
                      <DropdownMenu.Item
                        closeOnClick={false}
                        onClick={() => setShown(index)}
                      >
                        <span className={slots.behind()}>
                          {behind.media === undefined ? null : (
                            <span aria-hidden className={slots.behindMedia()}>
                              {behind.media}
                            </span>
                          )}
                          <span className={slots.behindLabel()}>
                            {behind.label}
                          </span>
                          <span aria-hidden className={slots.behindChevron()}>
                            <ChevronRight />
                          </span>
                        </span>
                      </DropdownMenu.Item>
                    </Fragment>
                  )
                })}
              </>
            ) : (
              <>
                <DropdownMenu.Item
                  closeOnClick={false}
                  onClick={() => setShown(null)}
                >
                  <span className={slots.back()}>
                    <span aria-hidden className={slots.behindChevron()}>
                      <ChevronLeft />
                    </span>
                    {sections[shown]?.behind?.backLabel}
                  </span>
                </DropdownMenu.Item>
                {sections[shown] ? renderSection(sections[shown], shown) : null}
              </>
            )}
            {shown === null && createAction ? (
              <>
                {listsScopes ? <DropdownMenu.Separator /> : null}
                <DropdownMenu.Item
                  disabledReason={createAction.disabledReason}
                  onClick={() => defer(createAction.onSelect)}
                >
                  <span className={slots.create()}>
                    <span aria-hidden className={slots.createIcon()}>
                      <Plus />
                    </span>
                    {createAction.label}
                  </span>
                </DropdownMenu.Item>
              </>
            ) : null}
            {shown === null &&
            actions.length > 0 &&
            (listsScopes || createAction) ? (
              <DropdownMenu.Separator />
            ) : null}
            {(shown === null ? actions : []).map((action, index) => (
              <Fragment key={action.id}>
                {action.divided && index > 0 ? (
                  <DropdownMenu.Separator />
                ) : null}
                <DropdownMenu.Item
                  disabledReason={action.disabledReason}
                  onClick={() => defer(action.onSelect)}
                  variant={action.variant ?? 'default'}
                >
                  <span className={slots.action()}>
                    {action.leftSection === undefined ? null : (
                      <span aria-hidden className={slots.actionIcon()}>
                        {action.leftSection}
                      </span>
                    )}
                    {action.label}
                  </span>
                </DropdownMenu.Item>
              </Fragment>
            ))}
          </div>
        </DropdownMenu.Content>
      </DropdownMenu>
    </span>
  )
}

export { ScopeSwitcher }

import { Menu } from '@base-ui/react/menu'
import { useControllableState } from '@turystack/react-hooks'
import { Fragment } from 'react'

import { Avatar } from '@/components/avatar'
import {
  type ColorScheme,
  useColorScheme,
} from '@/components/color-scheme-provider'
import { DropdownMenu } from '@/components/dropdown-menu'
import { ComposedSidebarMenuButton } from '@/components/layout/sidebar/sidebar.composed'
import { useTuryMessages } from '@/components/tury-messages-provider'
import {
  ChevronDown,
  ChevronUp,
  LogOut,
  Monitor,
  Moon,
  Pencil,
  Sun,
  UserPlus,
} from '@/internal/icons'
import { initialsOf } from '@/internal/initials'
import { useDeferredMenuAction } from '@/internal/menu-action'
import { axes } from '@/support/utils'

import { styles } from './account-menu.styles'

import type {
  AccountMenuPreference,
  AccountMenuProps,
  AccountMenuUser,
} from './account-menu.types'

/** The open menu's width: the header's email and greeting fit unclipped. */
const MENU_WIDTH = '20rem'

/**
 * The radio value of the account signed in now. Other accounts are valued by
 * their ids, which are never empty, so the empty string cannot collide.
 */
const CURRENT_ACCOUNT = ''

function AccountAvatar({
  account,
  size,
}: {
  account: AccountMenuUser
  size: 'sm' | 'md' | 'lg'
}) {
  return (
    // The name is always beside it, or names the trigger: the initials
    // would only repeat it to a screen reader.
    <Avatar alt="" decorative size={size} src={account.avatarSrc}>
      {initialsOf(account.name)}
    </Avatar>
  )
}

type AccountMenuSlots = ReturnType<typeof styles>

/** The order the appearance segments read in: the device's own first. */
const COLOR_SCHEMES: {
  icon: typeof Sun
  value: ColorScheme
}[] = [
  {
    icon: Monitor,
    value: 'system',
  },
  {
    icon: Sun,
    value: 'light',
  },
  {
    icon: Moon,
    value: 'dark',
  },
]

/**
 * One choice: its label over a pill of segments. The segments are the menu's
 * own radio items, so the menu's arrows reach them, and a pick leaves the
 * menu open — the choice applies at once and reads back where it was made.
 */
function AccountMenuChoice({
  preference,
  slots,
}: {
  preference: AccountMenuPreference
  slots: AccountMenuSlots
}) {
  return (
    <Menu.Group
      className={slots.preference()}
      data-testid="account-menu-preference"
    >
      <Menu.GroupLabel className={slots.preferenceLabel()}>
        {preference.label}
      </Menu.GroupLabel>
      <Menu.RadioGroup
        className={slots.preferenceTrack()}
        onValueChange={(next: string) => preference.onChange(next)}
        value={preference.value}
      >
        {preference.options.map((option) => (
          <Menu.RadioItem
            className={slots.preferenceOption()}
            closeOnClick={false}
            key={option.value}
            value={option.value}
          >
            {option.leftSection}
            <span className={slots.preferenceOptionLabel()}>
              {option.label}
            </span>
          </Menu.RadioItem>
        ))}
      </Menu.RadioGroup>
    </Menu.Group>
  )
}

/** The appearance choice, read from and written to the ColorSchemeProvider. */
function AccountMenuAppearance({ slots }: { slots: AccountMenuSlots }) {
  const labels = useTuryMessages()
  const { changeColorScheme, colorScheme } = useColorScheme()

  return (
    <AccountMenuChoice
      preference={{
        id: 'appearance',
        label: labels.accountMenu.appearance,
        onChange: (next) => changeColorScheme(next as ColorScheme),
        options: COLOR_SCHEMES.map(({ icon: Icon, value }) => ({
          label: labels.colorSchemeSwitcher[value],
          leftSection: <Icon aria-hidden />,
          value,
        })),
        value: colorScheme,
      }}
      slots={slots}
    />
  )
}

/**
 * The signed-in person's menu.
 *
 * A DropdownMenu headed by who is signed in, then the accounts to switch to,
 * the product's rows and sign out — always last, always there. The trigger is
 * the topbar's round avatar or the sidebar footer's account row.
 */
function AccountMenu({
  accounts,
  appearance = false,
  defaultOpen = false,
  greeting = false,
  items,
  onAddAccount,
  onEditAvatar,
  onOpenChange,
  onSignOut,
  onSwitchAccount,
  open: openProp,
  preferences,
  trigger = 'avatar',
  user,
}: AccountMenuProps) {
  const labels = useTuryMessages()
  const [open, setOpen] = useControllableState({
    defaultValue: defaultOpen,
    onChange: onOpenChange,
    value: openProp,
  })
  const slots = styles({
    trigger,
  })
  const hasAccounts = (accounts?.length ?? 0) > 0 || onAddAccount !== undefined
  const hasItems = (items?.length ?? 0) > 0
  const hasChoices = appearance || (preferences?.length ?? 0) > 0
  const { defer, sentinel } = useDeferredMenuAction()

  /** The current account is checked; picking another one switches to it. */
  function switchAccount(next: string) {
    setOpen(false)

    if (next !== CURRENT_ACCOUNT) {
      onSwitchAccount?.(next)
    }
  }

  return (
    <span
      className={slots.root()}
      {...axes(styles, {
        trigger,
      })}
      data-testid="account-menu"
    >
      <DropdownMenu onOpenChange={setOpen} open={open}>
        <DropdownMenu.Trigger asChild>
          {trigger === 'row' ? (
            <ComposedSidebarMenuButton
              slotClassName={slots.trigger()}
              data-testid="account-menu-trigger"
              description={user.email}
              leftSection={<AccountAvatar account={user} size="sm" />}
              rightSection={
                <span aria-hidden className={slots.triggerChevron()}>
                  <ChevronUp />
                  <ChevronDown />
                </span>
              }
              size="lg"
              tooltip={user.name}
            >
              {user.name}
            </ComposedSidebarMenuButton>
          ) : (
            <button
              aria-label={labels.accountMenu.trigger(user.name)}
              className={slots.trigger()}
              data-testid="account-menu-trigger"
              type="button"
            >
              <AccountAvatar account={user} size="md" />
            </button>
          )}
        </DropdownMenu.Trigger>
        <DropdownMenu.Content
          align={trigger === 'row' ? 'start' : 'end'}
          side={trigger === 'row' ? 'top' : 'bottom'}
          width={MENU_WIDTH}
        >
          {sentinel}
          <div className={slots.menu()} data-testid="account-menu-menu">
            <div className={slots.header()} data-testid="account-menu-header">
              <span className={slots.email()}>{user.email}</span>
              <span className={slots.avatar()}>
                <AccountAvatar account={user} size="lg" />
                {onEditAvatar ? (
                  <Menu.Item
                    aria-label={labels.accountMenu.editAvatar}
                    className={slots.editAvatar()}
                    data-testid="account-menu-edit-avatar"
                    onClick={() => defer(onEditAvatar)}
                  >
                    <Pencil aria-hidden />
                  </Menu.Item>
                ) : null}
              </span>
              <span className={slots.greeting()}>
                {greeting ? labels.accountMenu.greeting(user.name) : user.name}
              </span>
            </div>
            {hasAccounts ? (
              <>
                <DropdownMenu.Separator />
                <DropdownMenu.Group>
                  <DropdownMenu.Label>
                    {labels.accountMenu.switchAccount}
                  </DropdownMenu.Label>
                  <DropdownMenu.RadioGroup
                    onValueChange={switchAccount}
                    value={CURRENT_ACCOUNT}
                  >
                    <DropdownMenu.RadioItem value={CURRENT_ACCOUNT}>
                      <span className={slots.account()}>
                        <AccountAvatar account={user} size="sm" />
                        <span className={slots.accountText()}>
                          <span className={slots.accountName()}>
                            {user.name}
                          </span>
                          <span className={slots.accountEmail()}>
                            {user.email}
                          </span>
                        </span>
                      </span>
                    </DropdownMenu.RadioItem>
                    {accounts?.map((account) => (
                      <DropdownMenu.RadioItem
                        key={account.id}
                        value={account.id}
                      >
                        <span className={slots.account()}>
                          <AccountAvatar account={account} size="sm" />
                          <span className={slots.accountText()}>
                            <span className={slots.accountName()}>
                              {account.name}
                            </span>
                            <span className={slots.accountEmail()}>
                              {account.email}
                            </span>
                          </span>
                        </span>
                      </DropdownMenu.RadioItem>
                    ))}
                  </DropdownMenu.RadioGroup>
                  {onAddAccount ? (
                    <DropdownMenu.Item onClick={() => defer(onAddAccount)}>
                      <span aria-hidden className={slots.addAccountIcon()}>
                        <UserPlus />
                      </span>
                      {labels.accountMenu.addAccount}
                    </DropdownMenu.Item>
                  ) : null}
                </DropdownMenu.Group>
              </>
            ) : null}
            {hasItems ? (
              <>
                <DropdownMenu.Separator />
                {items?.map((item, index) => (
                  <Fragment key={item.id}>
                    {item.divided && index > 0 ? (
                      <DropdownMenu.Separator />
                    ) : null}
                    <DropdownMenu.Item
                      disabledReason={item.disabledReason}
                      onClick={() => defer(item.onSelect)}
                      variant={item.variant ?? 'default'}
                    >
                      {item.leftSection}
                      {item.label}
                    </DropdownMenu.Item>
                  </Fragment>
                ))}
              </>
            ) : null}
            {hasChoices ? (
              <>
                <DropdownMenu.Separator />
                {appearance ? <AccountMenuAppearance slots={slots} /> : null}
                {preferences?.map((preference) => (
                  <AccountMenuChoice
                    key={preference.id}
                    preference={preference}
                    slots={slots}
                  />
                ))}
              </>
            ) : null}
            <DropdownMenu.Separator />
            <DropdownMenu.Item onClick={() => defer(onSignOut)}>
              <LogOut aria-hidden />
              {labels.accountMenu.signOut}
            </DropdownMenu.Item>
          </div>
        </DropdownMenu.Content>
      </DropdownMenu>
    </span>
  )
}

export { AccountMenu }

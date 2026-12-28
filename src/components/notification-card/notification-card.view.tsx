import { tv } from 'tailwind-variants'

import { toDate } from '@/components/date-text/date-text.utils'
import { useLinkClick } from '@/components/navigation-provider'
import {
  formatNotificationTime,
  type NotificationClock,
} from '@/components/notification-list/notification-list.utils'
import { useTuryMessages } from '@/components/tury-messages-provider'
import { Bell, ChevronRight } from '@/internal/icons'
import { axes } from '@/support/utils'

import type { NotificationCardProps } from './notification-card.types'

const notificationCardStyles = tv({
  defaultVariants: {
    density: 'comfortable',
    interactive: false,
    read: true,
  },
  slots: {
    // A title-line tall box at the card's top padding: whatever control sits
    // in it is centred on the title's line, the same line the unread dot is on.
    actions:
      'notification-card-actions flex h-5 shrink-0 items-center self-start',
    body: 'notification-card-body flex min-w-0 flex-1 flex-col gap-0.5',
    // On the title's line, where the eye ends the row: the card opens something.
    chevron:
      'notification-card-chevron flex h-5 shrink-0 items-center text-muted-foreground [&_svg]:size-4',
    description:
      'notification-card-description line-clamp-2 text-muted-foreground',
    main: 'notification-card-main flex min-w-0 flex-1 items-start text-left outline-none',
    // Every row leads with a round media — the app's, or the bell — and the
    // unread dot sits on its corner, where a feed is scanned.
    media:
      'notification-card-media relative flex shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground [&_svg]:size-4',
    // The whole card lights up under the pointer, actions included: a reader
    // scans a feed card by card. accent, like Select and menu items — muted/50
    // barely showed on a popover or sheet.
    root: 'notification-card-root flex min-w-0 items-start gap-1 transition-colors',
    time: 'notification-card-time text-muted-foreground text-xs',
    title: 'notification-card-title min-w-0 text-foreground text-sm',
    unread:
      'notification-card-unread absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-primary ring-2 ring-(--surface,var(--background))',
    unreadLabel: 'notification-card-unread-label sr-only',
  },
  variants: {
    density: {
      comfortable: {
        actions: 'box-content pt-3',
        description: 'text-sm',
        main: 'gap-3 rounded-md p-3',
        media: 'size-10',
        root: 'rounded-md hover:bg-accent',
      },
      // Edge to edge, as the popover's rows: the same padding on every row,
      // and a rule under each but the last, wall to wall. A quiet hover: the
      // accent tint read as a selected row.
      compact: {
        actions: 'box-content pt-3',
        description: 'text-sm',
        main: 'gap-3 px-4 py-3',
        media: 'size-9',
        root: 'border-border hover:bg-muted/50 [.list-row:not(:last-child)_&]:border-b',
      },
    },
    // Only a card that opens something gets the pointer and the focus ring.
    interactive: {
      false: {},
      true: {
        main: 'cursor-pointer focus-visible:ring-3 focus-visible:ring-ring/50',
      },
    },
    read: {
      false: {
        title: 'font-semibold',
      },
      true: {
        title: 'font-normal',
      },
    },
  },
})

/**
 * The card as drawn, from a clock it is handed. NotificationCard keeps its own
 * clock live; NotificationList hands every row the one it already keeps, so a
 * feed of a hundred notifications runs one timer, not a hundred and one.
 * Not exported from the package.
 */
function NotificationCardView({
  actions,
  clock,
  density = 'comfortable',
  notification,
  onClick,
}: NotificationCardProps & {
  clock: NotificationClock
}) {
  const labels = useTuryMessages()
  const unread = !notification.read
  const interactive = Boolean(notification.href || onClick)
  const slots = notificationCardStyles({
    density,
    interactive,
    read: !unread,
  })
  const handleClick = onClick ? () => onClick(notification) : undefined
  // A card that goes somewhere follows the app's router, after onClick.
  const handleLinkClick = useLinkClick(notification.href, handleClick)

  const content = (
    <>
      <span className={slots.media()} data-testid="notification-card-media">
        {notification.media ?? <Bell />}
        {unread ? (
          <span
            aria-hidden
            className={slots.unread()}
            data-testid="notification-card-unread"
          />
        ) : null}
      </span>
      <span className={slots.body()}>
        <span className={slots.title()}>{notification.title}</span>
        {notification.description ? (
          <span className={slots.description()}>
            {notification.description}
          </span>
        ) : null}
        <time
          className={slots.time()}
          dateTime={toDate(notification.at)?.toISOString()}
        >
          {formatNotificationTime(notification.at, clock)}
        </time>
      </span>
      {unread ? (
        <span className={slots.unreadLabel()}>
          {labels.notifications.unread}
        </span>
      ) : null}
      {interactive ? (
        <span aria-hidden className={slots.chevron()}>
          <ChevronRight />
        </span>
      ) : null}
    </>
  )

  // The card's one control: a link when it goes somewhere, a button when it
  // does something, plain content otherwise. The actions sit beside it, never
  // inside, so no control is nested in another.
  const main = notification.href ? (
    <a
      className={slots.main()}
      href={notification.href}
      onClick={handleLinkClick}
    >
      {content}
    </a>
  ) : handleClick ? (
    <button className={slots.main()} onClick={handleClick} type="button">
      {content}
    </button>
  ) : (
    <div className={slots.main()}>{content}</div>
  )

  return (
    <div
      className={slots.root()}
      {...axes(notificationCardStyles, {
        density,
      })}
      data-read={unread ? 'false' : 'true'}
      data-testid="notification-card-root"
    >
      {main}
      {actions ? (
        <div className={slots.actions()} data-row-click-ignore>
          {actions}
        </div>
      ) : null}
    </div>
  )
}

export { NotificationCardView, notificationCardStyles }

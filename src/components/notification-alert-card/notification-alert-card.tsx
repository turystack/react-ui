import { useInterval } from '@turystack/react-hooks'
import { useState } from 'react'
import { tv } from 'tailwind-variants'

import { Button } from '@/components/button'
import { useFormat } from '@/components/format-provider'
import {
  formatNotificationTime,
  type NotificationClock,
} from '@/components/notification-list/notification-list.utils'
import { useTuryMessages } from '@/components/tury-messages-provider'
import { AlertCircle, Info, TriangleAlertIcon, X } from '@/internal/icons'
import { axes } from '@/support/utils'

import type {
  NotificationAlertCardLevel,
  NotificationAlertCardProps,
} from './notification-alert-card.types'

const LIVE_INTERVAL_MILLISECONDS = 60_000

const styles = tv({
  defaultVariants: {
    level: 'warning',
  },
  slots: {
    body: 'notification-alert-card-body flex min-w-0 flex-1 flex-col gap-1',
    close: 'notification-alert-card-close -mt-1 -mr-1 shrink-0',
    description:
      'notification-alert-card-description text-muted-foreground text-sm',
    footer:
      'notification-alert-card-footer flex flex-wrap items-center justify-end gap-2',
    head: 'notification-alert-card-head flex min-w-0 items-start gap-3',
    meta: 'notification-alert-card-meta text-muted-foreground text-xs',
    root: 'notification-alert-card-root flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-4 text-card-foreground',
    tile: 'notification-alert-card-tile flex size-10 shrink-0 items-center justify-center rounded-lg [&_svg]:size-5',
    title: 'notification-alert-card-title font-semibold text-sm leading-5',
  },
  variants: {
    level: {
      critical: {
        tile: 'bg-destructive/15 text-destructive',
      },
      info: {
        tile: 'bg-primary/15 text-primary',
      },
      warning: {
        tile: 'bg-warning/15 text-warning',
      },
    },
  },
})

const LEVEL_ICON: Record<NotificationAlertCardLevel, () => React.ReactNode> = {
  critical: () => <AlertCircle />,
  info: () => <Info />,
  warning: () => <TriangleAlertIcon />,
}

export function NotificationAlertCard({
  action,
  at,
  description,
  icon,
  level = 'warning',
  onClose,
  source,
  title,
}: NotificationAlertCardProps) {
  const labels = useTuryMessages()
  const format = useFormat()
  const [, setTick] = useState(0)
  const slots = styles({ level })

  // "3 days ago" stays true only so long.
  useInterval(() => setTick((tick) => tick + 1), LIVE_INTERVAL_MILLISECONDS)

  const clock: NotificationClock = {
    locale: format.locale,
    now: new Date(),
    timeZone: format.timeZone,
    today: labels.notifications.today,
    yesterday: labels.notifications.yesterday,
  }
  const when = at ? formatNotificationTime(at, clock) : undefined
  const meta = [source, when].filter(Boolean).join(' · ')

  return (
    <article
      className={slots.root()}
      {...axes(styles, {
        level,
      })}
      data-testid="notification-alert-card"
    >
      <div className={slots.head()}>
        <span aria-hidden className={slots.tile()}>
          {icon ?? LEVEL_ICON[level]()}
        </span>
        <div className={slots.body()}>
          <h3 className={slots.title()}>{title}</h3>
          {meta ? <p className={slots.meta()}>{meta}</p> : null}
        </div>
        {onClose ? (
          <span className={slots.close()}>
            <Button
              ariaLabel={labels.common.close}
              onClick={onClose}
              size="icon-sm"
              type="button"
              variant="ghost"
            >
              <X />
            </Button>
          </span>
        ) : null}
      </div>
      <p className={slots.description()}>{description}</p>
      <div className={slots.footer()}>
        <Button href={action.href} onClick={action.onClick} size="sm">
          {action.label}
        </Button>
      </div>
    </article>
  )
}

export { styles as notificationAlertCardStyles }

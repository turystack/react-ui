import { type DataOutcome, useControllableState } from '@turystack/react-hooks'
import { ArrowRightIcon, CheckCheckIcon } from '@turystack/react-icons'
import { useRef, useState } from 'react'
import { tv } from 'tailwind-variants'
import { Badge } from '@/components/badge'
import { Button } from '@/components/button'
import { Indicator } from '@/components/indicator'
import { useLinkClick } from '@/components/navigation-provider'
import { NotificationFilter } from '@/components/notification-filter'
import type { NotificationFilterStatus } from '@/components/notification-filter/notification-filter.types'
import { NotificationList } from '@/components/notification-list'
import type { NotificationItem } from '@/components/notification-list/notification-list.types'
import { Popover } from '@/components/popover'
import { ComposedSheet } from '@/components/sheet/sheet.composed'
import { useTuryMessages } from '@/components/tury-messages-provider'

import { Bell } from '@/internal/icons'

import type { NotificationCenterProps } from './notification-center.types'

const DEFAULT_LIMIT = 5

const styles = tv({
  slots: {
    bell: 'notification-center-bell flex items-center justify-center',
    // The popover has no padding: header, rows and footer run wall to wall,
    // each rule from edge to edge.
    footer:
      'notification-center-footer flex w-full items-center justify-center gap-1.5 border-border border-t bg-muted/60 px-4 py-3 font-medium text-foreground text-sm outline-none transition-colors hover:bg-muted focus-visible:bg-muted [&_svg]:size-4',
    header:
      'notification-center-header flex min-h-14 min-w-0 items-center justify-between gap-2 border-border border-b py-3 pr-3 pl-4',
    // Secondary to the title: small, muted, the icon at the text's size.
    markAll:
      'notification-center-mark-all shrink-0 [&_button]:h-7 [&_button]:px-2 [&_button]:font-normal [&_button]:text-xs [&_svg]:size-3.5',
    heading: 'notification-center-heading flex min-w-0 items-center gap-2',
    list: 'notification-center-list max-h-[28rem] overflow-y-auto',
    panel: 'notification-center-panel flex min-w-0 flex-col',
    root: 'notification-center-root inline-flex',
    sheetBody: 'notification-center-sheet-body flex min-w-0 flex-col gap-3',
    sheetHeader:
      'notification-center-sheet-header flex min-w-0 flex-wrap items-center justify-between gap-2',
    title:
      'notification-center-title font-heading font-medium text-base leading-none',
  },
  variants: {
    triggerSize: {
      md: { bell: 'size-8' },
      sm: { bell: 'size-7' },
    },
  },
})

function mapOutcome(
  outcome: DataOutcome<NotificationItem[]>,
  map: (items: NotificationItem[]) => NotificationItem[],
): DataOutcome<NotificationItem[]> {
  return outcome.status === 'success'
    ? { ...outcome, data: map(outcome.data) }
    : outcome
}

export function NotificationCenter(properties: NotificationCenterProps) {
  const {
    ariaLabel,
    counts,
    defaultOpen = false,
    defaultSheetOpen = false,
    emptySection,
    endReachedSection,
    hasMore,
    itemActions,
    limit = DEFAULT_LIMIT,
    loadingMore,
    onItemClick,
    onLoadMore,
    onMarkAllRead,
    onOpenChange,
    onSheetOpenChange,
    open: openProp,
    sheetOpen: sheetOpenProp,
    triggerSize = 'sm',
    triggerVariant = 'ghost',
    unreadCount,
    viewAll,
  } = properties
  const labels = useTuryMessages()
  const rootRef = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useControllableState({
    defaultValue: defaultOpen,
    onChange: onOpenChange,
    value: openProp,
  })
  const [sheetOpen, setSheetOpen] = useControllableState({
    defaultValue: defaultSheetOpen,
    onChange: onSheetOpenChange,
    value: sheetOpenProp,
  })
  const [status, setStatus] = useState<NotificationFilterStatus>('all')
  const slots = styles({ triggerSize })

  const loaded = properties.outcome
    ? properties.outcome.status === 'success'
      ? properties.outcome.data
      : []
    : (properties.items ?? [])
  // The counts read, when given, is the only source: a number it has not
  // answered yet is no number, never one counted from the page loaded.
  const unread =
    unreadCount ??
    (counts ? counts.unread : loaded.filter((item) => !item.read).length)
  const filterCounts = counts
    ? { all: counts.all, unread }
    : {
        unread,
      }
  // Never hidden: "Mark all as read" stays where it is looked for, inert and
  // saying why while nothing is unread. An unknown count is not "nothing".
  const nothingUnread = unread === 0

  const withData = (map: (items: NotificationItem[]) => NotificationItem[]) =>
    properties.outcome
      ? { outcome: mapOutcome(properties.outcome, map) }
      : { items: map(properties.items ?? []), loading: properties.loading }

  const latest = withData((items) => items.slice(0, limit))
  const filtered = withData((items) =>
    status === 'unread' ? items.filter((item) => !item.read) : items,
  )

  // How many there are, beside the title: the counts read's total, else the rows loaded.
  const total = counts ? counts.all : loaded.length
  const handleViewAllLink = useLinkClick(
    viewAll && viewAll !== 'sheet' ? viewAll.href : undefined,
    () => setOpen(false),
  )

  const markAll = onMarkAllRead ? (
    <Button
      disabledReason={
        nothingUnread ? labels.notifications.nothingUnread : undefined
      }
      leftSection={<CheckCheckIcon />}
      onClick={onMarkAllRead}
      size="sm"
      type="button"
      variant="link-muted"
    >
      {labels.notifications.markAllRead}
    </Button>
  ) : null

  const openSheet = () => {
    setOpen(false)
    setSheetOpen(true)
  }

  // The sheet has no trigger of its own — the "View all" that opened it left
  // with the popover — so focus is sent back to the bell by hand.
  const focusBell = () =>
    rootRef.current?.querySelector<HTMLElement>('button') ?? null

  const content = (
    <div className={slots.panel()} data-testid="notification-center-panel">
      <div className={slots.header()}>
        <div className={slots.heading()}>
          <h2 className={slots.title()}>{labels.notifications.title}</h2>
          {total !== undefined && total > 0 ? (
            <Badge size="sm" variant="secondary">
              {total > 99 ? '99+' : total}
            </Badge>
          ) : null}
        </div>
        {markAll ? <span className={slots.markAll()}>{markAll}</span> : null}
      </div>
      <div className={slots.list()}>
        <NotificationList
          density="compact"
          emptySection={emptySection}
          loadingRows={limit > 3 ? 3 : limit}
          onItemClick={
            onItemClick
              ? (item) => {
                  setOpen(false)
                  onItemClick(item)
                }
              : undefined
          }
          {...latest}
        />
      </div>
      {viewAll === 'sheet' ? (
        <button className={slots.footer()} onClick={openSheet} type="button">
          {labels.notifications.viewAll}
          <ArrowRightIcon aria-hidden />
        </button>
      ) : viewAll ? (
        <a
          className={slots.footer()}
          href={viewAll.href}
          onClick={handleViewAllLink}
        >
          {labels.notifications.viewAll}
          <ArrowRightIcon aria-hidden />
        </a>
      ) : null}
    </div>
  )

  return (
    <span
      className={slots.root()}
      data-testid="notification-center"
      ref={rootRef}
    >
      <Popover
        align="end"
        asChild
        content={content}
        onOpenChange={setOpen}
        open={open}
        padding="none"
        width="lg"
      >
        <Button
          ariaLabel={ariaLabel ?? labels.notifications.trigger(unread ?? 0)}
          size={triggerSize === 'md' ? 'icon-md' : 'icon-sm'}
          type="button"
          variant={triggerVariant}
        >
          {/* Inside the button, so the one control keeps one name: the count
              is in that name, not read beside it. Pinned to a box almost the
              button's size rather than to the 16px glyph, so the badge sits
              on the button's corner instead of covering the bell. */}
          <Indicator count={unread ?? 0} variant="destructive">
            <span className={slots.bell()}>
              <Bell />
            </span>
          </Indicator>
        </Button>
      </Popover>
      {viewAll === 'sheet' ? (
        <ComposedSheet
          fillOnPhone
          finalFocus={focusBell}
          onChange={setSheetOpen}
          open={sheetOpen}
          side="right"
          size="sm"
        >
          <ComposedSheet.Header bordered closable>
            <div className={slots.sheetHeader()}>
              <ComposedSheet.Header.Title>
                {labels.notifications.title}
              </ComposedSheet.Header.Title>
              {markAll}
            </div>
          </ComposedSheet.Header>
          <ComposedSheet.Body>
            <div className={slots.sheetBody()}>
              <NotificationFilter
                counts={filterCounts}
                onStatusChange={setStatus}
                status={status}
              />
              {/* Unread filters the rows already loaded. Paging on under it
                  would pull every older page looking for unread ones, since a
                  short filtered list keeps the sentinel in view. */}
              <NotificationList
                emptySection={emptySection}
                endReachedSection={
                  status === 'all' ? endReachedSection : undefined
                }
                groupBy="day"
                hasMore={status === 'all' ? hasMore : undefined}
                headingLevel={3}
                itemActions={itemActions}
                loadingMore={status === 'all' ? loadingMore : undefined}
                onItemClick={onItemClick}
                onLoadMore={status === 'all' ? onLoadMore : undefined}
                {...filtered}
              />
            </div>
          </ComposedSheet.Body>
        </ComposedSheet>
      ) : null}
    </span>
  )
}

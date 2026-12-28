import { useInterval } from '@turystack/react-hooks'
import { useId, useMemo, useState } from 'react'

import { Button } from '@/components/button'
import { useFormat } from '@/components/format-provider'
import { useTuryMessages } from '@/components/tury-messages-provider'
import { ChevronLeft, ChevronRight } from '@/internal/icons'
import { axes } from '@/support/utils'

import { styles } from './scheduler.shared'
import type { SchedulerProps } from './scheduler.types'
import {
  DEFAULT_HOURS,
  formatMonthTitle,
  formatRangeTitle,
  shiftDate,
  visibleDays,
  zonedMoment,
} from './scheduler.utils'
import { SchedulerMonth } from './scheduler-month'
import type { SchedulerFormat } from './scheduler-slot'
import { SchedulerTimeGrid } from './scheduler-time-grid'

const NOW_REFRESH_MILLISECONDS = 60_000
const DEFAULT_MAX_SLOTS_PER_DAY = 3

export function Scheduler({
  date,
  defaultDate,
  hours = DEFAULT_HOURS,
  label,
  maxSlotsPerDay = DEFAULT_MAX_SLOTS_PER_DAY,
  onDateChange,
  onRangeSelect,
  onSlotMove,
  onSlotSelect,
  resources,
  rightSection,
  slots,
  snapMinutes = 30,
  todayIcon,
  view = 'week',
  weekStartsOn = 0,
}: SchedulerProps) {
  const messages = useTuryMessages()
  const { locale, timeFormat, timeZone } = useFormat()
  const titleId = `${useId()}-title`

  const [uncontrolledDate, setUncontrolledDate] = useState(
    () => defaultDate ?? new Date(),
  )
  const shownDate = date ?? uncontrolledDate
  const [now, setNow] = useState(() => new Date())
  const [navigations, setNavigations] = useState(0)
  const [announcement, setAnnouncement] = useState('')

  useInterval(() => setNow(new Date()), NOW_REFRESH_MILLISECONDS)

  const labels = messages.scheduler
  const format = useMemo<SchedulerFormat>(
    () => ({
      labels,
      locale,
      timeFormat,
      timeZone,
    }),
    [labels, locale, timeFormat, timeZone],
  )
  const anchorDay = zonedMoment(shownDate, timeZone).day
  const today = zonedMoment(now, timeZone)
  const days = useMemo(
    () => visibleDays(view, anchorDay, weekStartsOn),
    [anchorDay, view, weekStartsOn],
  )

  const changeDate = (next: Date) => {
    setNavigations((count) => count + 1)

    if (date === undefined) {
      setUncontrolledDate(next)
    }

    onDateChange?.(next)
  }

  const style = styles()
  const navigation = {
    day: [labels.previousDay, labels.nextDay],
    month: [labels.previousMonth, labels.nextMonth],
    week: [labels.previousWeek, labels.nextWeek],
  }[view]
  const shared = {
    announce: setAnnouncement,
    days,
    format,
    navigations,
    onRangeSelect,
    onSlotMove,
    onSlotSelect,
    resources,
    slots,
    titleId,
  }

  return (
    <section
      aria-label={label}
      className={style.root()}
      data-testid="scheduler"
      {...axes(styles, {
        snapMinutes: String(snapMinutes) as '15' | '30',
        view,
      })}
    >
      <div className={style.toolbar()}>
        <div className={style.navigation()}>
          <Button
            data-testid="scheduler-today"
            leftSection={todayIcon}
            onClick={() => changeDate(new Date())}
            size="sm"
            variant="outline"
          >
            {labels.today}
          </Button>
          <Button
            ariaLabel={navigation[0]}
            data-testid="scheduler-previous"
            onClick={() => changeDate(shiftDate(shownDate, view, -1, timeZone))}
            size="icon-sm"
            variant="ghost"
          >
            <ChevronLeft />
          </Button>
          <Button
            ariaLabel={navigation[1]}
            data-testid="scheduler-next"
            onClick={() => changeDate(shiftDate(shownDate, view, 1, timeZone))}
            size="icon-sm"
            variant="ghost"
          >
            <ChevronRight />
          </Button>
        </div>
        <span
          aria-live="polite"
          className={style.title()}
          data-testid="scheduler-title"
          id={titleId}
        >
          {view === 'month'
            ? formatMonthTitle(anchorDay, locale)
            : formatRangeTitle(days, locale)}
        </span>
        {rightSection ? (
          <div className={style.toolbarSection()}>{rightSection}</div>
        ) : null}
      </div>

      {view === 'month' ? (
        <SchedulerMonth
          {...shared}
          anchorDay={anchorDay}
          maxSlotsPerDay={maxSlotsPerDay}
          today={today.day}
        />
      ) : (
        <SchedulerTimeGrid
          {...shared}
          hours={hours}
          snapMinutes={snapMinutes}
          today={today}
          view={view}
        />
      )}

      <span
        aria-atomic="true"
        aria-live="polite"
        className={style.live()}
        data-testid="scheduler-live"
      >
        {announcement}
      </span>
    </section>
  )
}

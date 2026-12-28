/**
 * Scheduler
 *
 * A calendar of bookable slots — a month of events, a week of lessons with
 * seats left, a day of rooms side by side — that the reader browses, opens,
 * books into and rearranges.
 *
 * Behavior:
 * - Three views. `month` draws the whole weeks that hold the month of `date`,
 *   each day with its slots stacked. `week` draws the seven days that hold `date`, starting on
 *   `weekStartsOn` (0 is Sunday, like Calendar). `day` draws `date` alone: one
 *   column per entry of `resources`, or a single column when there are none.
 *   In the week view every slot shares its day's column, whatever its
 *   resource; in the day view a slot whose `resourceId` names no resource is
 *   not drawn
 * - Days, hours and "today" are read in the time zone of the FormatProvider
 *   above it (the runtime's own zone when it gives none), and every word and
 *   time is formatted with its locale — and its `timeFormat`, when set. A
 *   slot is placed by the wall-clock time it has in that zone, so the same
 *   instants line up the same way on a server, in a test and in a browser
 *   set to another zone
 * - Only the hours in `hours` are drawn (default 8 to 20). A slot running
 *   past them is cut at the edge; one entirely outside them is not drawn. A
 *   slot that crosses midnight is drawn in each day it touches
 * - In the month a day shows up to `maxSlotsPerDay` slots (default 3); the
 *   rest are behind a "+2 more" button that opens the whole day in a popup,
 *   where they open and move like the others. A slot that runs over several days is one bar across them, cut and resumed
 *   at the end of a week. `hours` and `resources` do not change the month
 * - An `allDay` slot belongs to days, not to hours: it covers every day from
 *   the one holding `startsAt` to the one holding the last moment before
 *   `endsAt`, so midnight to the next midnight is one day. The week and day
 *   views draw it in a strip above the hours, which exists only while there
 *   is something in it
 * - Slots that overlap in a column sit side by side, each as wide as its
 *   group of overlapping slots allows; slots that do not overlap keep the
 *   full width
 * - `capacity` shows "3 of 8" (the `scheduler.capacity` label). A slot whose
 *   `booked` reaches its `capacity` is painted muted whatever its `tone` and
 *   its name ends in the `scheduler.full` label — it stays selectable, so a
 *   product can still open it (a waiting list, the roster)
 * - Every slot carries its whole story as its accessible name: title, the
 *   resource in the week and month views, start–end or "All day", capacity — "Yoga, 14:00–15:00, 3
 *   of 8". With `onSlotSelect` a slot is a button (click, Enter or Space);
 *   without it, a list item. The slots of a column are a list named by the
 *   column ("Monday, November 23")
 * - The toolbar moves one day, week or month back and forward and jumps to the
 *   range holding today; its title states the range ("Nov 22 – 28, 2026") and
 *   is announced politely when it changes. `date` is controlled with
 *   `onDateChange`, or left to the component with `defaultDate` (default:
 *   today). `rightSection` sits at the end of the toolbar — a view switcher
 *   is the usual guest
 * - A line marks the current time in today's column, refreshed every
 *   minute; it is decoration (`aria-hidden`)
 * - Picking free time is on only with `onRangeSelect`. The grid behind the
 *   slots becomes an ARIA grid of `snapMinutes` cells (15 or 30, default 30)
 *   named by day and time, one tab stop with the arrow keys moving inside it.
 *   By pointer: press on a cell and drag up or down its column; release
 *   reports the range, snapped to whole cells (a click reports one cell). By
 *   keyboard: Shift with Up or Down grows the range from where it started,
 *   Enter or Space reports it (or the focused cell alone), Escape drops it.
 *   The range is announced in a live region as it grows. The component never
 *   keeps the new booking — `onRangeSelect` is only a request. In the month
 *   the cells are days: the drag runs over days, Shift with any arrow grows
 *   the range, and what is reported is whole days with `allDay: true`
 * - Moving a slot is on only with `onSlotMove`; `movable: false` pins one
 *   slot. By pointer: drag it (a press that does not travel is still a
 *   click); a touch scrolls instead. By keyboard: M on the slot, the arrow
 *   keys, then Enter or Space to confirm, Escape to cancel. A slot with hours
 *   keeps its length, and in the month its time; an `allDay` slot only
 *   changes days. In the day view, crossing to another column changes the
 *   resource. The place it would land is drawn and announced as it goes.
 *   `onSlotMove` is only a request: until `slots` changes, the slot stays
 *   where it was
 *
 * Implementation:
 * - Pure date math in `scheduler.utils.ts` (zoned days and minutes with
 *   `Intl`, overlap lanes, positions as percentages of the drawn hours);
 *   `scheduler-time-grid.tsx` draws the week and the day,
 *   `scheduler-month.tsx` the month, and `use-slot-move.ts` moves in both;
 *   the drawing is a CSS grid sharing one column template between the
 *   background and the slot layer, so slots and cells always line up
 * - <Scheduler
 *     label="Class schedule"
 *     view="week"
 *     date={week}
 *     onDateChange={setWeek}
 *     slots={lessons.map((lesson) => ({ id: lesson.lesson_id, title: lesson.name, startsAt: lesson.starts_at, endsAt: lesson.ends_at, capacity: lesson.capacity, booked: lesson.booked }))}
 *     onSlotSelect={(id) => openLesson(id)}
 *     onRangeSelect={({ startsAt, endsAt }) => openNewLesson(startsAt, endsAt)}
 *   />
 *
 * Dependencies: Button, FormatProvider, Popover, TuryMessagesProvider
 */

import type { ReactNode } from 'react'

export type SchedulerView = 'day' | 'week' | 'month'

export type SchedulerSlotTone = 'neutral' | 'accent' | 'warning' | 'muted'

export type SchedulerSnapMinutes = 15 | 30

export type SchedulerWeekStartsOn = 0 | 1 | 2 | 3 | 4 | 5 | 6

export type SchedulerSlot = {
  allDay?: boolean // belongs to whole days, not hours (default false)
  booked?: number // seats taken; shown with capacity (default 0)
  capacity?: number // seats in total; shows "3 of 8"
  endsAt: Date // when it ends (required)
  id: string // stable identity; what onSlotSelect reports (required)
  movable?: boolean // false pins it when onSlotMove is on (default true)
  resourceId?: string // the resource it belongs to; its column in the day view
  startsAt: Date // when it starts (required)
  title: string // what it is: "Yoga" (required)
  tone?: SchedulerSlotTone // how it is painted (default 'neutral')
}

export type SchedulerResource = {
  id: string // stable identity; what a slot's resourceId names (required)
  label: string // the column heading in the day view (required)
}

export type SchedulerHours = {
  from: number // first hour drawn, 0–23 (required)
  to: number // hour the grid ends at, 1–24 (required)
}

export type SchedulerRange = {
  allDay?: boolean // true when whole days were picked (month view)
  endsAt: Date // end of the picked time
  resourceId?: string // the resource column it was picked in (day view)
  startsAt: Date // start of the picked time
}

export type SchedulerMove = {
  endsAt: Date // when it would end
  resourceId?: string // the resource it would belong to
  slotId: string // the slot moved
  startsAt: Date // when it would start
}

export type SchedulerProps = {
  date?: Date // controlled: any instant inside the range shown
  defaultDate?: Date // uncontrolled start (default: now)
  hours?: SchedulerHours // the hours drawn (default 8 to 20)
  label: string // names the scheduler (required)
  maxSlotsPerDay?: number // slots a month day shows before "+2 more" (default 3)
  onDateChange?: (date: Date) => void // the toolbar moved to another range
  onRangeSelect?: (range: SchedulerRange) => void // enables picking free time
  onSlotMove?: (move: SchedulerMove) => void // enables moving slots
  onSlotSelect?: (slotId: string) => void // makes every slot a button
  resources?: SchedulerResource[] // one column each in the day view
  rightSection?: ReactNode // content at the end of the toolbar
  slots: SchedulerSlot[] // every slot (required)
  snapMinutes?: SchedulerSnapMinutes // cell size for picking (default 30)
  todayIcon?: ReactNode // icon before the Today words (default: none)
  view?: SchedulerView // day, week or month (default 'week')
  weekStartsOn?: SchedulerWeekStartsOn // first day of the week (default 0)
}

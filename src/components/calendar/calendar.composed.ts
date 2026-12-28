import type { ComponentType } from 'react'

import { Calendar } from './calendar'
import type { CalendarProps } from './calendar.types'

/**
 * The class a component of this package adds to a Calendar it paints itself.
 *
 * Not part of `CalendarProps` (STY-1: no consumer restyles a Calendar). The
 * date inputs still need their own slot class and corner on the Calendar they
 * render in a popup, so they hand it in through `ComposedCalendar`.
 */
export type CalendarComposedProps = {
  className?: string
}

/**
 * `Calendar` as the components of this package see it. Same component, wider
 * type; outside the barrel on purpose, so a consumer can never reach it.
 */
export const ComposedCalendar = Calendar as ComponentType<
  CalendarProps & CalendarComposedProps
>

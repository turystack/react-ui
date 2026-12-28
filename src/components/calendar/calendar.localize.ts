import type { DayPickerProps } from 'react-day-picker'

type MonthLabels = {
  nextMonth: string
  previousMonth: string
}

/**
 * The words of the calendar in the FormatProvider locale. Month and weekday
 * names come from Intl, as in every formatter of the package, so an app gets
 * its own language without shipping a date-fns locale. English is what
 * react-day-picker already writes, and it is left as it is.
 */
export function calendarWordsOf(
  locale: string,
  { nextMonth, previousMonth }: MonthLabels,
): Pick<DayPickerProps, 'formatters' | 'labels'> {
  if (new Intl.Locale(locale).language === 'en') {
    return {}
  }

  const caption = new Intl.DateTimeFormat(locale, {
    month: 'long',
    year: 'numeric',
  })
  const day = new Intl.DateTimeFormat(locale, {
    dateStyle: 'full',
  })
  const month = new Intl.DateTimeFormat(locale, {
    month: 'long',
  })
  const shortWeekday = new Intl.DateTimeFormat(locale, {
    weekday: 'short',
  })
  const longWeekday = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
  })
  const fields = new Intl.DisplayNames(locale, {
    type: 'dateTimeField',
  })
  const today = new Intl.RelativeTimeFormat(locale, {
    numeric: 'auto',
  }).format(0, 'day')

  return {
    formatters: {
      formatCaption: (date) => caption.format(date),
      formatMonthDropdown: (date) => month.format(date),
      formatWeekdayName: (date) => shortWeekday.format(date).replace('.', ''),
    },
    labels: {
      labelDayButton: (date, modifiers) =>
        modifiers.today ? `${today}, ${day.format(date)}` : day.format(date),
      labelGrid: (date) => caption.format(date),
      labelMonthDropdown: () => fields.of('month') as string,
      labelNext: () => nextMonth,
      labelPrevious: () => previousMonth,
      labelWeekday: (date) => longWeekday.format(date),
      labelYearDropdown: () => fields.of('year') as string,
    },
  }
}

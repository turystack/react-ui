import { tv } from 'tailwind-variants'

export const styles = tv({
  defaultVariants: {
    snapMinutes: '30',
    view: 'week',
  },
  slots: {
    allDayCell:
      'scheduler-all-day-cell min-w-0 border-border border-e last:border-e-0 data-target:bg-primary/10',
    allDayLabel:
      'scheduler-all-day-label border-border border-e pt-1 pe-2 text-end text-muted-foreground text-xs leading-tight',
    allDayLayer:
      'scheduler-all-day-layer pointer-events-none absolute start-18 end-0 top-12 h-(--scheduler-all-day-height)',
    allDayRow:
      'scheduler-all-day-row grid h-(--scheduler-all-day-height) border-border border-b',
    body: 'scheduler-body w-full min-w-0 overflow-x-auto rounded-lg border border-border bg-background',
    canvas: 'scheduler-canvas relative w-max min-w-full',
    cell: [
      'scheduler-cell min-w-0 border-border border-e outline-none last:border-e-0',
      'aria-selected:bg-primary/10',
      'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
    ],
    column: 'scheduler-column relative min-w-0',
    columnDay:
      'scheduler-column-day rounded-full px-1.5 font-medium text-foreground text-sm tabular-nums',
    columnHeader:
      'scheduler-column-header flex min-w-0 flex-col items-center justify-center gap-0.5 border-border border-e px-1 text-center last:border-e-0',
    columnName: 'scheduler-column-name sr-only',
    columnResource:
      'scheduler-column-resource w-full truncate font-medium text-foreground text-sm',
    columnWeekday:
      'scheduler-column-weekday text-muted-foreground text-xs uppercase',
    columns:
      'scheduler-columns pointer-events-none absolute end-0 start-18 top-[calc(3rem+var(--scheduler-all-day-height,0rem))] bottom-0 grid',
    corner: 'scheduler-corner border-border border-e',
    ghost:
      'scheduler-ghost pointer-events-none absolute inset-x-0.5 z-10 flex min-h-5 flex-col overflow-hidden rounded-md border-2 border-primary border-dashed bg-primary/10 px-1.5 py-1 text-foreground text-xs leading-tight',
    ghostTime: 'scheduler-ghost-time truncate tabular-nums',
    ghostTitle: 'scheduler-ghost-title truncate font-medium',
    grid: 'scheduler-grid select-none',
    headerRow:
      'scheduler-header-row sticky top-0 z-20 grid h-12 border-border border-b bg-background',
    instructions: 'scheduler-instructions sr-only',
    live: 'scheduler-live sr-only',
    month: 'scheduler-month',
    monthCell: [
      'scheduler-month-cell min-w-0 border-border border-e p-1 outline-none last:border-e-0',
      'data-outside:bg-muted/30',
      'aria-selected:bg-primary/10 data-target:bg-primary/10',
      'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
    ],
    monthDay:
      'scheduler-month-day inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 font-medium text-foreground text-xs tabular-nums',
    monthHeader:
      'scheduler-month-header sticky top-0 z-20 grid h-9 grid-cols-[repeat(7,minmax(6rem,1fr))] border-border border-b bg-background',
    monthLayer:
      'scheduler-month-layer relative h-(--scheduler-month-week-height)',
    monthWeek: 'scheduler-month-week',
    monthWeekCells:
      'scheduler-month-week-cells grid h-(--scheduler-month-week-height) grid-cols-[repeat(7,minmax(6rem,1fr))] border-border border-b in-[.scheduler-month-week:last-child]:border-b-0',
    monthWeeks:
      'scheduler-month-weeks pointer-events-none absolute inset-x-0 top-9',
    more: [
      'scheduler-more flex h-full w-full min-w-0 cursor-pointer items-center rounded-sm px-1.5 text-start font-medium text-muted-foreground text-xs outline-none',
      'hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50',
    ],
    moreItem: 'scheduler-more-item pointer-events-auto absolute h-5 px-0.5',
    moreList: 'scheduler-more-list m-0 flex list-none flex-col gap-1 p-0',
    morePanel:
      'scheduler-more-panel flex max-h-80 flex-col gap-2 overflow-y-auto p-3',
    morePanelItem: 'scheduler-more-panel-item h-7 shrink-0',
    morePanelTitle: 'scheduler-more-panel-title font-medium text-sm',
    navigation: 'scheduler-navigation flex items-center gap-1',
    nowLine: [
      'scheduler-now-line pointer-events-none absolute inset-x-0 z-10 h-0.5 -translate-y-1/2 bg-destructive',
      'before:absolute before:-start-1 before:-top-1 before:size-2.5 before:rounded-full before:bg-destructive',
    ],
    root: 'scheduler flex w-full min-w-0 flex-col gap-3',
    row: 'scheduler-row grid border-t first:border-t-0',
    rows: 'scheduler-rows',
    segment: [
      'scheduler-segment relative flex h-full w-full min-w-0 items-center gap-1 overflow-hidden rounded-sm border border-s-3 px-1 text-start text-xs leading-none outline-none',
      'transition-shadow focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none',
      'data-continues-after:rounded-e-none data-continues-after:border-e-0',
      'data-continues-before:rounded-s-none data-continues-before:border-s',
    ],
    segmentItem: [
      'scheduler-segment-item pointer-events-auto absolute h-6 px-0.5 py-px',
      'before:absolute before:inset-x-0.5 before:inset-y-px before:rounded-sm before:bg-background',
    ],
    segmentList: 'scheduler-segment-list m-0 list-none p-0',
    segmentTime: 'scheduler-segment-time shrink-0 tabular-nums opacity-80',
    segmentTitle: 'scheduler-segment-title min-w-0 truncate font-medium',
    slot: [
      'scheduler-slot flex h-full w-full min-w-0 flex-col items-start justify-start gap-0.5 overflow-hidden rounded-md border border-s-4 px-1.5 py-1 text-start text-xs leading-tight outline-none',
      'transition-shadow focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none',
    ],
    slotCapacity:
      'scheduler-slot-capacity ms-auto shrink-0 font-medium tabular-nums',
    slotDetails:
      'scheduler-slot-details flex w-full min-w-0 shrink-0 flex-wrap items-baseline gap-x-1 gap-y-0.5',
    slotItem:
      'scheduler-slot-item pointer-events-auto absolute min-h-5 px-0.5 py-px',
    slotList: 'scheduler-slot-list m-0 list-none p-0',
    slotMeta: 'scheduler-slot-meta min-w-0 truncate tabular-nums opacity-80',
    slotName: 'scheduler-slot-name sr-only',
    slotTitle: 'scheduler-slot-title w-full shrink-0 truncate font-medium',
    time: 'scheduler-time border-border border-e pe-2 pt-0.5 text-end text-muted-foreground text-xs tabular-nums leading-none',
    title:
      'scheduler-title min-w-0 flex-1 truncate font-medium text-foreground text-sm',
    toolbar: 'scheduler-toolbar flex flex-wrap items-center gap-2',
    toolbarSection: 'scheduler-toolbar-section ms-auto flex items-center gap-2',
  },
  variants: {
    hourStart: {
      false: {
        row: 'border-border/50 border-dashed',
      },
      true: {
        row: 'border-border',
      },
    },
    interactive: {
      true: {
        segment: 'cursor-pointer hover:shadow-sm',
        slot: 'cursor-pointer hover:shadow-sm',
      },
    },
    lifted: {
      true: {
        segment: 'opacity-50',
        slot: 'opacity-50',
      },
    },
    movable: {
      true: {
        segment: 'select-none',
        slot: 'select-none',
      },
    },
    moving: {
      true: {
        canvas: 'cursor-grabbing',
      },
    },
    outside: {
      true: {
        monthDay: 'text-muted-foreground',
      },
    },
    passive: {
      true: {
        moreItem: 'pointer-events-none',
        segmentItem: 'pointer-events-none',
        slotItem: 'pointer-events-none',
      },
    },
    selectable: {
      true: {
        cell: 'cursor-cell hover:bg-muted/50',
        monthCell: 'cursor-cell hover:bg-muted/50',
      },
    },
    snapMinutes: {
      '15': {
        row: 'h-3.5',
      },
      '30': {
        row: 'h-7',
      },
    },
    today: {
      true: {
        columnDay: 'bg-primary text-primary-foreground',
        columnWeekday: 'text-foreground',
        monthDay: 'bg-primary text-primary-foreground',
      },
    },
    tone: {
      accent: {
        segment:
          'border-primary/30 border-s-primary bg-primary/10 text-foreground',
        slot: 'border-primary/30 border-s-primary bg-primary/10 text-foreground',
      },
      muted: {
        segment:
          'border-border border-s-muted-foreground/40 bg-muted text-muted-foreground',
        slot: 'border-border border-s-muted-foreground/40 bg-muted text-muted-foreground',
      },
      neutral: {
        segment:
          'border-border border-s-foreground/40 bg-card text-card-foreground',
        slot: 'border-border border-s-foreground/40 bg-card text-card-foreground',
      },
      warning: {
        segment:
          'border-warning/30 border-s-warning bg-warning/10 text-foreground',
        slot: 'border-warning/30 border-s-warning bg-warning/10 text-foreground',
      },
    },
    view: {
      day: {
        allDayRow:
          'grid-cols-[4.5rem_repeat(var(--scheduler-column-count),minmax(10rem,1fr))]',
        columns:
          'grid-cols-[repeat(var(--scheduler-column-count),minmax(10rem,1fr))]',
        headerRow:
          'grid-cols-[4.5rem_repeat(var(--scheduler-column-count),minmax(10rem,1fr))]',
        row: 'grid-cols-[4.5rem_repeat(var(--scheduler-column-count),minmax(10rem,1fr))]',
      },
      month: {},
      week: {
        allDayRow:
          'grid-cols-[4.5rem_repeat(var(--scheduler-column-count),minmax(7rem,1fr))]',
        columns:
          'grid-cols-[repeat(var(--scheduler-column-count),minmax(7rem,1fr))]',
        headerRow:
          'grid-cols-[4.5rem_repeat(var(--scheduler-column-count),minmax(7rem,1fr))]',
        row: 'grid-cols-[4.5rem_repeat(var(--scheduler-column-count),minmax(7rem,1fr))]',
      },
    },
  },
})

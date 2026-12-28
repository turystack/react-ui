/**
 * Pagination
 *
 * Page navigation control with rows-per-page selector.
 * Supports offset (page-based), cursor (prev/next) and load-more modes.
 *
 * Behavior:
 * - Offset mode: shows "X-Y of Z" with page prev/next buttons
 * - Cursor mode: shows prev/next buttons based on hasPreviousPage/hasNextPage
 * - Load-more mode: one "Load more" button for a cursor list that appends —
 *   no total, no page numbers, no going back (API-7). `loading` shows the
 *   spinner and blocks it; `hasMore={false}` leaves it in place, inert, with
 *   the `allLoaded` reason as tooltip and accessible description (ARC-ERR-9)
 * - Rows-per-page: dropdown selector; options default to [10, 20, 50, 100]
 * - A new page size is one gesture and fires one event: `onRowsPerPageChange`
 *   alone, never an `onPageChange(1)` beside it. The caller starts over from
 *   the first page in that same update — `{ limit, page: 1 }` — because a
 *   caller that writes its whole state at once (the address of a list) would
 *   have the second event land on top of the first, with the old size
 * - Previous/next at the first/last page stay focusable but inert, with
 *   the `onFirstPage`/`onLastPage` reason as tooltip and accessible
 *   description (UST-8, ARC-ERR-9) — never the bare `disabled` attribute
 * - Every name comes from the `pagination` labels (@turystack/react-i18n): the
 *   landmark (`label`), the previous/next buttons and the rows-per-page Select,
 *   which is named by `rowsPerPage` like the caption beside it
 *
 * Implementation:
 * - Offset: calculate displayed range, total pages from total/rowsPerPage
 * - Cursor: simple prev/next with boolean enablement
 * - <Pagination mode="offset" page={1} rowsPerPage={20} total={100}
 *     onPageChange={setPage}
 *     onRowsPerPageChange={(next) => { setRpp(next); setPage(1) }} />
 * - <Pagination mode="cursor" rowsPerPage={20} hasNextPage onNextPage={next} />
 * - <Pagination mode="load-more" hasMore={hasNextPage} loading={isFetchingNextPage}
 *     onLoadMore={fetchNextPage} />
 *
 * Dependencies: Button, Select, TuryMessagesProvider, internal icons (ChevronLeft, ChevronRight)
 */

type OffsetPaginationProps = {
  mode: 'offset' // traditional page-based pagination
  page: number // current page number (required)
  rowsPerPage: number // items per page (required)
  rowsPerPageOptions?: number[] // page sizes offered in the selector
  total: number // total item count (required)
  onPageChange: (page: number) => void // fires on page navigation
  onRowsPerPageChange: (rowsPerPage: number) => void // fires alone on a new size; go to page 1 in the same update
}

type CursorPaginationProps = {
  mode: 'cursor' // cursor-based pagination (for infinite/API-driven)
  rowsPerPage: number // items per page
  rowsPerPageOptions?: number[] // page sizes offered in the selector
  hasPreviousPage?: boolean // enables previous button
  hasNextPage?: boolean // enables next button
  onPreviousPage?: () => void // fires on previous navigation
  onNextPage?: () => void // fires on next navigation
  onRowsPerPageChange?: (rowsPerPage: number) => void // fires on rows-per-page change
}

type LoadMorePaginationProps = {
  mode: 'load-more' // cursor list that appends: one "Load more", no total
  hasMore: boolean // false: the button stays, inert, saying all is loaded
  loading?: boolean // a page is in flight: spinner, blocks the button
  onLoadMore: () => void // fires to fetch and append the next page
}

export type PaginationProps =
  | OffsetPaginationProps
  | CursorPaginationProps
  | LoadMorePaginationProps

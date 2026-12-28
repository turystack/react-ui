import type { ReactNode } from 'react'

/**
 * Page
 *
 * The inside of a shell: the block a route renders into Layout.Content.
 *
 * Behavior:
 * - A column with one rhythm, so every screen in an app is spaced alike
 * - Header lays the identity out against the action: breadcrumbs above, then
 *   icon, title and description on one side and whatever you hand it on the
 *   other
 * - The header row wraps: when it cannot keep about 16rem for the title block
 *   beside the action, the action moves to its own line under the title
 *   rather than squeezing the title and description into a narrow column
 * - `width` narrows the column to what the page shows and centres it: `form`
 *   576px, `detail` 672px, `collection` 768px, `wide` 896px, `full` (default)
 *   the whole shell. Only a table or a dashboard needs the full width; a form or
 *   a detail reads calmer in a narrow column. The loading, error and empty
 *   states rendered inside the page take the same width, so nothing jumps when
 *   the content lands
 * - Header carries an `eyebrow` (a small line above the title: "Step 2 of 4"),
 *   a `badge` right after the title, and either a `back` link to the parent
 *   above the title or the `breadcrumbs` trail — never both, the type refuses
 *   the pair
 * - Before the title goes an `icon`, drawn in a tinted square, or a `media`
 *   rendered as-is (a large Avatar on a profile) — the type refuses the pair
 * - `description` is a block, not a paragraph: a line of text, or a Flex of
 *   facts (rating · distance · hours) without invalid HTML
 * - Toolbar and Content are slots: children, plus an `id`
 * - Header, Toolbar and Content take an `id` that lands on the element, so a
 *   part can be an in-page anchor target (AnchorNav, `#activity` links) —
 *   a page with several Content blocks can link to each
 *
 * Implementation:
 * - Header is the only part with layout props, because its arrangement is fixed;
 *   everything else is composition, so nothing here wraps a component you
 *   could not have placed yourself
 * - Renders no landmark: Layout.Main already is one, and a page inside it is a
 *   section of that main, not a second one
 * - `width` is a semantic name, not a size: the page declares what it is and
 *   the value lives in the class (`max-w-xl` … `max-w-4xl`), published as
 *   `data-width` so a theme retunes it with `.page-root[data-width="form"]`
 * - `back` renders a link when it has an `href` and a button when it only has
 *   an `onClick`; the type demands one of the two
 * - `breadcrumbs` is data rather than a nested <Breadcrumb>, because the trail
 *   is the same three elements every time and the composition is the part that
 *   gets written differently on every page
 * - <Page width="detail">
 *     <Page.Header
 *       back={{ href: '/clubs', label: 'Clubs' }}
 *       badge={<Badge variant="success">Premium</Badge>}
 *       eyebrow="Step 2 of 4"
 *       title="Affiliates"
 *     />
 *     …
 *   </Page>
 * - <Page.Header media={<Avatar size="xl" … />} title="Ana Souza" description="Member since 2021" />
 * - <Page>
 *     <Page.Header
 *       action={<Button>New order</Button>}
 *       breadcrumbs={[{ label: 'Orders' }]}
 *       description="Every order, across every channel."
 *       icon={<Package />}
 *       title="Orders"
 *     />
 *     <Page.Toolbar><Search … /></Page.Toolbar>
 *     <Page.Content><Table … /></Page.Content>
 *   </Page>
 *
 * Dependencies: Breadcrumb component, @turystack/react-icons (ArrowLeft)
 */

/**
 * What the page shows, which decides how wide its column is: form 576px,
 * detail 672, collection 768, wide 896, full the whole content area.
 */
export type PageWidth = 'form' | 'detail' | 'collection' | 'wide' | 'full'

export type PageProps = {
  width?: PageWidth // column width by content; default full
}

/** One step of the trail. The last one is the current page and never a link. */
export type PageBreadcrumb = {
  label: ReactNode
  href?: string
}

/**
 * The way back to the parent page. A link when it has an `href`, a button when
 * it only has an `onClick` — one of the two is required, so it always goes
 * somewhere.
 */
export type PageHeaderBack =
  | {
      label: string // the parent's name, written after the arrow
      href: string // where the link goes
      onClick?: () => void // runs on click, beside the navigation
    }
  | {
      label: string // the parent's name, written after the arrow
      href?: never
      onClick: () => void // runs on click; the control renders as a button
    }

type PageHeaderBaseProps = {
  title: ReactNode // what this page is (required)
  eyebrow?: ReactNode // small muted line above the title, e.g. "Step 2 of 4"
  badge?: ReactNode // inline right after the title
  description?: ReactNode // under the title; may hold block content (a Flex)
  action?: ReactNode // at the row's end; wraps under the title when narrow
  id?: string // DOM id, the target of an in-page anchor link
}

/**
 * The `never`s are what keeps `back` and `breadcrumbs` apart: without them
 * TypeScript accepts any property that exists in some member of the union, so
 * a header with both would compile and render two ways up.
 */
export type PageHeaderTrailProps = PageHeaderBaseProps & {
  breadcrumbs?: PageBreadcrumb[] // the trail above the title
  back?: never
}

export type PageHeaderBackProps = PageHeaderBaseProps & {
  back: PageHeaderBack // ← parent link above the title, instead of a trail
  breadcrumbs?: never
}

/**
 * What sits before the title: an `icon` in the header's tinted square, or a
 * `media` drawn by the caller (a large Avatar) — never both.
 */
export type PageHeaderIconProps = {
  icon?: ReactNode // mark beside the title, in a tinted square
  media?: never
}

export type PageHeaderMediaProps = {
  media: ReactNode // rendered as-is before the title, e.g. a large Avatar
  icon?: never
}

export type PageHeaderProps = (PageHeaderTrailProps | PageHeaderBackProps) &
  (PageHeaderIconProps | PageHeaderMediaProps)

export type PageToolbarProps = {
  id?: string // DOM id, the target of an in-page anchor link
}

export type PageContentProps = {
  id?: string // DOM id, the target of an in-page anchor link
}

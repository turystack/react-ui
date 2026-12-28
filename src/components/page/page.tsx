import { Fragment, type PropsWithChildren } from 'react'
import { tv } from 'tailwind-variants'

import { Breadcrumb } from '@/components/breadcrumb'
import { useLinkClick } from '@/components/navigation-provider'
import { ArrowLeft } from '@/internal/icons'
import { axes } from '@/support/utils'

import type {
  PageContentProps,
  PageHeaderBack,
  PageHeaderProps,
  PageProps,
  PageToolbarProps,
} from './page.types'

const styles = tv({
  defaultVariants: {
    width: 'full',
  },
  slots: {
    content: 'page-content flex min-w-0 flex-col gap-4',
    header: 'page-header flex min-w-0 flex-col gap-3',
    // The identity and the action are two blocks, not a row of five things.
    // `items-start` rather than `items-center`, because a two-line description
    // would otherwise drag a one-line button down to the middle of it.
    //
    // `flex-wrap` plus a 16rem basis on the identity: once the row cannot give
    // the title block 16rem beside the action, the action drops to a line of
    // its own under it, instead of squeezing the title and description into a
    // column a few words wide. Below 16rem the identity still shrinks to fit.
    headerMain:
      'page-header-main flex min-w-0 flex-wrap items-start justify-between gap-x-4 gap-y-3',
    headerAction: 'page-header-action flex shrink-0 items-center gap-2',
    headerBack: [
      'page-header-back inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-sm',
      'text-muted-foreground text-sm transition-colors hover:text-foreground',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
      '[&_svg]:size-4 [&_svg]:shrink-0',
    ],
    headerBadge: 'page-header-badge flex shrink-0 items-center',
    headerDescription: 'page-header-description text-muted-foreground text-sm',
    headerEyebrow:
      'page-header-eyebrow font-medium text-muted-foreground text-xs',
    // The title truncates and the badge never shrinks, so a long name gives
    // way before the status beside it does.
    headerHeading: 'page-header-heading flex min-w-0 items-center gap-2',
    headerIcon: [
      'page-header-icon flex size-10 shrink-0 items-center justify-center rounded-lg',
      'bg-muted text-foreground [&_svg]:size-5 [&_svg]:shrink-0',
    ],
    // A media is drawn by the caller (a large Avatar): no square, no tint —
    // the slot only keeps it from shrinking beside the title.
    headerMedia: 'page-header-media flex shrink-0 items-center',
    headerIdentity:
      'page-header-identity flex min-w-0 grow basis-64 items-center gap-3',
    headerText: 'page-header-text flex min-w-0 flex-col gap-1',
    headerTitle:
      'page-header-title truncate font-semibold text-xl tracking-tight',
    root: 'page-root flex min-w-0 flex-col gap-6',
    toolbar: 'page-toolbar flex min-w-0 flex-col gap-3',
  },
  variants: {
    // The width lives in the class, on the token scale, so a theme retunes it
    // with `.page-root[data-width="form"]` without touching a screen. `w-full`
    // keeps a narrow page from collapsing to its content inside a flex parent.
    width: {
      collection: { root: 'mx-auto w-full max-w-3xl' },
      detail: { root: 'mx-auto w-full max-w-2xl' },
      form: { root: 'mx-auto w-full max-w-xl' },
      full: {},
      wide: { root: 'mx-auto w-full max-w-4xl' },
    },
  },
})

const {
  content: contentClass,
  header: headerClass,
  headerAction: headerActionClass,
  headerBack: headerBackClass,
  headerBadge: headerBadgeClass,
  headerDescription: headerDescriptionClass,
  headerEyebrow: headerEyebrowClass,
  headerHeading: headerHeadingClass,
  headerIcon: headerIconClass,
  headerIdentity: headerIdentityClass,
  headerMain: headerMainClass,
  headerMedia: headerMediaClass,
  headerText: headerTextClass,
  headerTitle: headerTitleClass,
  toolbar: toolbarClass,
} = styles()

function PageRoot({ children, width }: PropsWithChildren<PageProps>) {
  return (
    <div
      className={styles({ width }).root()}
      data-testid="page-root"
      {...axes(styles, { width })}
    >
      {children}
    </div>
  )
}

function PageHeaderBackControl({ back }: { back: PageHeaderBack }) {
  // The way back is the app's router when it handed one in, so going back to
  // the list is a client navigation and not a document load.
  const handleLinkClick = useLinkClick(back.href, back.onClick)
  const content = (
    <>
      <ArrowLeft />
      {back.label}
    </>
  )

  // A destination is a link, announced and openable as one; a handler with
  // nowhere to go is an action, and an anchor without an href is a control
  // the keyboard cannot reach.
  if (back.href === undefined) {
    return (
      <button
        className={headerBackClass()}
        data-testid="page-header-back"
        onClick={back.onClick}
        type="button"
      >
        {content}
      </button>
    )
  }

  return (
    <a
      className={headerBackClass()}
      data-testid="page-header-back"
      href={back.href}
      onClick={handleLinkClick}
    >
      {content}
    </a>
  )
}

function PageHeader({
  action,
  back,
  badge,
  breadcrumbs,
  description,
  eyebrow,
  icon,
  id,
  media,
  title,
}: PageHeaderProps) {
  return (
    <div className={headerClass()} data-testid="page-header" id={id}>
      {back === undefined ? null : <PageHeaderBackControl back={back} />}
      {breadcrumbs === undefined || breadcrumbs.length === 0 ? null : (
        <Breadcrumb>
          <Breadcrumb.List>
            {breadcrumbs.map((crumb, index) => {
              // The last step is where the reader already is, so it is a page
              // rather than a link — an anchor to here is a control that does
              // nothing, and assistive tech announces it as one.
              const isCurrent = index === breadcrumbs.length - 1

              // The separator is the item's sibling, not its child: both are
              // <li>, and one inside the other is invalid HTML that React warns
              // about on every render. Between every two crumbs, too — a crumb
              // with no link used to lose the separator after it.
              return (
                <Fragment key={crumb.href ?? String(crumb.label)}>
                  <Breadcrumb.Item>
                    {isCurrent || crumb.href === undefined ? (
                      <Breadcrumb.Page>{crumb.label}</Breadcrumb.Page>
                    ) : (
                      <Breadcrumb.Link href={crumb.href}>
                        {crumb.label}
                      </Breadcrumb.Link>
                    )}
                  </Breadcrumb.Item>
                  {isCurrent ? null : <Breadcrumb.Separator />}
                </Fragment>
              )
            })}
          </Breadcrumb.List>
        </Breadcrumb>
      )}

      <div className={headerMainClass()} data-testid="page-header-main">
        <div
          className={headerIdentityClass()}
          data-testid="page-header-identity"
        >
          {icon === undefined ? null : (
            <span className={headerIconClass()} data-slot="page-header-icon">
              {icon}
            </span>
          )}
          {media === undefined ? null : (
            <div className={headerMediaClass()} data-slot="page-header-media">
              {media}
            </div>
          )}
          <div className={headerTextClass()}>
            {eyebrow === undefined ? null : (
              <span
                className={headerEyebrowClass()}
                data-testid="page-header-eyebrow"
              >
                {eyebrow}
              </span>
            )}
            <div className={headerHeadingClass()}>
              <h1 className={headerTitleClass()}>{title}</h1>
              {badge === undefined ? null : (
                <span
                  className={headerBadgeClass()}
                  data-testid="page-header-badge"
                >
                  {badge}
                </span>
              )}
            </div>
            {/* A div, not a <p>: a description may hold block content (a
                Flex of facts), which a paragraph cannot contain. */}
            {description === undefined ? null : (
              <div
                className={headerDescriptionClass()}
                data-testid="page-header-description"
              >
                {description}
              </div>
            )}
          </div>
        </div>

        {action === undefined ? null : (
          <div className={headerActionClass()} data-testid="page-header-action">
            {action}
          </div>
        )}
      </div>
    </div>
  )
}

function PageToolbar({ children, id }: PropsWithChildren<PageToolbarProps>) {
  return (
    <div className={toolbarClass()} data-testid="page-toolbar" id={id}>
      {children}
    </div>
  )
}

function PageContent({ children, id }: PropsWithChildren<PageContentProps>) {
  return (
    <div className={contentClass()} data-testid="page-content" id={id}>
      {children}
    </div>
  )
}

const Page = Object.assign(PageRoot, {
  Content: PageContent,
  Header: PageHeader,
  Toolbar: PageToolbar,
})

export { Page }

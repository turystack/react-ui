import { tv } from 'tailwind-variants'

import { Layout } from '@/components/layout'

import type { LayoutSkeletonProps } from './layout-skeleton.types'

/** Rows of each group of the rail: enough to read as a menu, whatever menu it is. */
const RAIL_GROUPS = [6, 3, 3]

const styles = tv({
  slots: {
    // The tint every Skeleton has, so what the page loads next goes on in it.
    box: 'layout-skeleton-box block rounded-md bg-muted',
    card: 'layout-skeleton-card h-56 rounded-xl border bg-card',
    column: 'layout-skeleton-column flex w-full flex-col gap-4',
    header: 'layout-skeleton-header flex items-center gap-2',
    page: 'layout-skeleton-page flex flex-col gap-6',
    root: 'layout-skeleton-root',
    title: 'layout-skeleton-title flex items-center gap-3',
    titleText: 'layout-skeleton-title-text flex flex-col gap-2',
  },
})

const { box, card, column, header, page, root, title, titleText } = styles()

function Box({ size }: { size: string }) {
  return <span className={box({ class: size })} />
}

function Rail() {
  return (
    <Layout.Sidebar collapsible="hover">
      <Layout.Sidebar.Header>
        <Layout.Sidebar.Brand logo={<Box size="size-8" />}>
          <Box size="h-3 w-24" />
        </Layout.Sidebar.Brand>
      </Layout.Sidebar.Header>
      <Layout.Sidebar.Content>
        {RAIL_GROUPS.map((rows, group) => (
          <Layout.Sidebar.Group key={group}>
            <Layout.Sidebar.Group.Label>
              <Box size="h-2 w-14" />
            </Layout.Sidebar.Group.Label>
            <Layout.Sidebar.Group.Content>
              <Layout.Sidebar.Menu>
                {Array.from({ length: rows }, (_, row) => (
                  <Layout.Sidebar.Menu.Item key={row}>
                    <Layout.Sidebar.Menu.Button>
                      <Box size="size-4 shrink-0" />
                      <Box size={row % 2 === 0 ? 'h-3 w-24' : 'h-3 w-32'} />
                    </Layout.Sidebar.Menu.Button>
                  </Layout.Sidebar.Menu.Item>
                ))}
              </Layout.Sidebar.Menu>
            </Layout.Sidebar.Group.Content>
          </Layout.Sidebar.Group>
        ))}
      </Layout.Sidebar.Content>
    </Layout.Sidebar>
  )
}

function SidebarOutline() {
  return (
    <Layout.Sidebar.Provider width="md">
      <Rail />
      <Layout padding="lg">
        <Layout.Header
          rightSection={
            <span className={header()}>
              <Box size="size-8 rounded-full" />
              <Box size="size-8 rounded-full" />
            </span>
          }
          size="md"
        />
        <Layout.Main>
          <Layout.Content maxWidth="lg">
            <div className={page()}>
              <div className={title()}>
                <Box size="size-10 rounded-lg" />
                <div className={titleText()}>
                  <Box size="h-5 w-40" />
                  <Box size="h-3 w-64" />
                </div>
              </div>
              <div className={card()} />
            </div>
          </Layout.Content>
        </Layout.Main>
      </Layout>
    </Layout.Sidebar.Provider>
  )
}

function ColumnOutline({ split }: { split: boolean }) {
  return (
    <Layout
      aside={split ? <Layout.Content bg="muted" span={2} /> : undefined}
      asideFrom="lg"
      columnSpan={3}
      variant="centered"
    >
      <Layout.Header
        leftSection={<Box size="h-6 w-36" />}
        padding="lg"
        size="lg"
      />
      <Layout.Main>
        <Layout.Content maxWidth="xs" paddingVertical="sm">
          <div className={column()}>
            <Box size="h-6 w-48 self-center" />
            <Box size="h-3 w-64 max-w-full self-center" />
            <Box size="h-(--field-height-md) w-full rounded-lg" />
            <Box size="h-(--field-height-md) w-full rounded-lg" />
            <Box size="h-10 w-full rounded-lg" />
          </div>
        </Layout.Content>
      </Layout.Main>
      <Layout.Footer padding="lg" size="lg">
        <Box size="h-4 w-32" />
      </Layout.Footer>
    </Layout>
  )
}

function LayoutSkeleton({ layout }: LayoutSkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={root()}
      data-layout={layout}
      data-testid="layout-skeleton"
      inert
    >
      {layout === 'sidebar' ? (
        <SidebarOutline />
      ) : (
        <ColumnOutline split={layout === 'split'} />
      )}
    </div>
  )
}

export { LayoutSkeleton }

import type { ReactElement } from 'react'

type Library = typeof import('../../src/index')

/** Exported in capitals, and nothing to draw. */
export const NOT_COMPONENTS = [
  'ColorSchemeContext',
  'ComponentDefaultsContext',
  'LayoutContext',
  'PortalContext',
  'TuryMessagesContext',
]

/** The formats of the page: without a time zone each side would use its own. */
export const PAGE_FORMAT = {
  locale: 'pt-BR',
  timeZone: 'America/Sao_Paulo',
} as const

const NOW = new Date('2026-12-01T15:00:00Z')
const PICTURE = 'data:image/gif;base64,R0lGODlhAQABAAAAACw='

const PLANS = [
  { id: 'monthly', name: 'Monthly', place: 'Beach' },
  { id: 'yearly', name: 'Yearly', place: 'Town' },
]

const nothing = () => {}
const pending = () => new Promise<never>(() => {})

/**
 * One drawing of every component, with the library it comes from handed in:
 * the same cases are drawn by the copy a server loads and by a browser's.
 */
export function componentCases(ui: Library): Record<string, ReactElement> {
  const {
    Accordion,
    AccountMenu,
    ActionImpact,
    ActionMenu,
    Alert,
    AnchorNav,
    AttentionStrip,
    Avatar,
    Backdrop,
    Badge,
    Board,
    BooleanText,
    Box,
    Breadcrumb,
    BrowserFrame,
    BulkActions,
    Button,
    Calendar,
    Card,
    Carousel,
    Checkbox,
    Checklist,
    CodeBlock,
    Collapsible,
    ColorPicker,
    ColorSchemeProvider,
    ColorSchemeSwitcher,
    ComponentDefaultsProvider,
    Confirm,
    Container,
    CopyButton,
    CurrencyInput,
    DataTransferExport,
    DataTransferImport,
    DateInput,
    DateRangeInput,
    DateText,
    DateTimeInput,
    DescriptionList,
    DocumentInput,
    DocumentText,
    DropdownMenu,
    DurationText,
    EditableText,
    EmptyState,
    FilePicker,
    FileSizeText,
    FilterBar,
    FilterChip,
    Flex,
    Float,
    FloatingBar,
    Form,
    FormatProvider,
    Grid,
    Identity,
    Image,
    Indicator,
    Input,
    Label,
    Layout,
    LayoutSkeleton,
    Lightbox,
    List,
    Loaded,
    Loader,
    LoadingBar,
    LoadingOverlay,
    MapView,
    MaskInput,
    Modal,
    MoneyText,
    NavigationProvider,
    NotificationAlertCard,
    NotificationCard,
    NotificationCenter,
    NotificationFilter,
    NotificationList,
    NumberInput,
    NumberText,
    OTPInput,
    Page,
    Pagination,
    PasswordInput,
    PhoneFrame,
    PhoneInput,
    PhoneText,
    Popconfirm,
    Popover,
    PortalProvider,
    Progress,
    Protected,
    ProtectedProvider,
    QrCode,
    QrScanner,
    Radio,
    Rating,
    Resizable,
    Reveal,
    RichText,
    RichTextInput,
    Scheduler,
    ScopeSwitcher,
    ScrollArea,
    Search,
    SegmentedControl,
    Select,
    Separator,
    Sheet,
    SignaturePad,
    Skeleton,
    Slider,
    SpotlightSearch,
    Stat,
    Stepper,
    Steps,
    Switch,
    Table,
    Tabs,
    Tag,
    TagsInput,
    TextReveal,
    Textarea,
    TimeInput,
    Timeline,
    Toast,
    Toggle,
    Tooltip,
    Tree,
    TruncatedText,
    TuryMessagesProvider,
    TuryProvider,
    Typography,
    Unavailable,
    Uploader,
  } = ui

  const notifications = [{ at: NOW, id: '1', title: 'Order received' }]

  return {
    Accordion: (
      <Accordion defaultValue="when" type="single">
        <Accordion.Item value="when">
          <Accordion.Trigger>When?</Accordion.Trigger>
          <Accordion.Content>Today.</Accordion.Content>
        </Accordion.Item>
      </Accordion>
    ),
    AccountMenu: (
      <AccountMenu
        onSignOut={nothing}
        user={{ email: 'ana@example.com', name: 'Ana Souza' }}
      />
    ),
    ActionImpact: (
      <ActionImpact
        description="It leaves the list."
        impact={{ retry: nothing, status: 'pending' }}
        title="Delete the plan?"
      />
    ),
    ActionMenu: (
      <ActionMenu actions={[{ id: 'edit', label: 'Edit', onSelect: nothing }]} />
    ),
    Alert: (
      <Alert>
        <Alert.Title>Saved</Alert.Title>
      </Alert>
    ),
    AnchorNav: <AnchorNav items={[{ id: 'plans', label: 'Plans' }]} />,
    AttentionStrip: (
      <AttentionStrip items={[{ id: 'late', label: 'late', value: '3' }]} />
    ),
    Avatar: <Avatar>AS</Avatar>,
    Backdrop: <Backdrop decoration={<svg />}>Hero</Backdrop>,
    Badge: <Badge>New</Badge>,
    Board: (
      <Board
        columnOf={(plan) => plan.id}
        columns={[{ id: 'monthly', label: 'Monthly' }]}
        itemKey="id"
        items={PLANS}
        renderCard={(plan) => plan.name}
      />
    ),
    BooleanText: <BooleanText value />,
    Box: <Box component="section">Plans</Box>,
    Breadcrumb: (
      <Breadcrumb>
        <Breadcrumb.List>
          <Breadcrumb.Item>
            <Breadcrumb.Link href="/">Home</Breadcrumb.Link>
          </Breadcrumb.Item>
        </Breadcrumb.List>
      </Breadcrumb>
    ),
    BrowserFrame: (
      <BrowserFrame address="acme.com" ariaLabel="The panel">
        Orders
      </BrowserFrame>
    ),
    BulkActions: (
      <BulkActions
        actions={[{ id: 'archive', label: 'Archive', onRun: nothing }]}
        selection={['1']}
      />
    ),
    Button: <Button href="/plans">Plans</Button>,
    Calendar: <Calendar mode="single" selected={NOW} />,
    Card: (
      <Card href="/plans">
        <Card.Header>
          <Card.Title>Plan</Card.Title>
        </Card.Header>
      </Card>
    ),
    Carousel: (
      <Carousel>
        <Carousel.Content>
          <Carousel.Item>One</Carousel.Item>
        </Carousel.Content>
        <Carousel.Previous />
        <Carousel.Next />
        <Carousel.Dots />
      </Carousel>
    ),
    Checkbox: <Checkbox label="Accept" />,
    Checklist: <Checklist items={[{ done: true, id: '1', label: 'Name' }]} />,
    CodeBlock: <CodeBlock value={{ id: 1 }} />,
    Collapsible: (
      <Collapsible defaultOpen>
        <Collapsible.Trigger>More</Collapsible.Trigger>
        <Collapsible.Panel>Details</Collapsible.Panel>
      </Collapsible>
    ),
    ColorPicker: <ColorPicker />,
    ColorSchemeProvider: <ColorSchemeProvider>Page</ColorSchemeProvider>,
    ColorSchemeSwitcher: <ColorSchemeSwitcher />,
    ComponentDefaultsProvider: (
      <ComponentDefaultsProvider defaults={{ Button: { size: 'lg' } }}>
        <Button>Send</Button>
      </ComponentDefaultsProvider>
    ),
    Confirm: (
      <Confirm
        description="It leaves the list."
        onConfirm={nothing}
        open
        title="Delete?"
      />
    ),
    Container: <Container>Page</Container>,
    CopyButton: <CopyButton value="A1" />,
    CurrencyInput: <CurrencyInput />,
    DataTransferExport: (
      <DataTransferExport<(typeof PLANS)[number]>
        columns={[{ key: 'name', label: 'Name' }]}
        defaultOpen
        onExport={pending}
        resultLink={() => null}
      />
    ),
    DataTransferImport: (
      <DataTransferImport<(typeof PLANS)[number]>
        columns={[{ key: 'name', label: 'Name' }]}
        defaultOpen
        onImport={pending}
        onUpload={pending}
        resultLink={() => null}
      />
    ),
    DateInput: <DateInput defaultValue={NOW} />,
    DateRangeInput: <DateRangeInput />,
    DateText: <DateText value={NOW} />,
    DateTimeInput: <DateTimeInput defaultValue={NOW} />,
    DescriptionList: (
      <DescriptionList items={[{ copyable: true, label: 'Code', value: 'A1' }]} />
    ),
    DocumentInput: <DocumentInput variant="cpf" />,
    DocumentText: <DocumentText value="11144477735" />,
    DropdownMenu: (
      <DropdownMenu open>
        <DropdownMenu.Trigger asChild>
          <Button>More</Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item>Edit</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>
    ),
    DurationText: <DurationText value={90} />,
    EditableText: (
      <EditableText onSave={pending} value="Morning walk" />
    ),
    EmptyState: <EmptyState title="Nothing here" />,
    FilePicker: <FilePicker onSelect={nothing} />,
    FileSizeText: <FileSizeText value={2048} />,
    FilterBar: <FilterBar>Filters</FilterBar>,
    FilterChip: <FilterChip label="Status" />,
    Flex: <Flex gap="3xl">Row</Flex>,
    Float: <Float>Phone</Float>,
    FloatingBar: <FloatingBar label="Actions">Unsaved</FloatingBar>,
    Form: (
      <Form>
        <Form.Field label="Name">
          <Input name="name" />
        </Form.Field>
      </Form>
    ),
    FormatProvider: (
      <FormatProvider
        format={{ locale: 'pt-BR', timeZone: 'America/Sao_Paulo' }}
      >
        <DateText value={NOW} variant="dateTime" />
      </FormatProvider>
    ),
    Grid: (
      <Grid columns={{ base: 1, md: 2 }} gap="2xl">
        <Grid.Item>Cell</Grid.Item>
      </Grid>
    ),
    Identity: <Identity title="Ana Souza" />,
    Image: <Image alt="The beach" src={PICTURE} />,
    Indicator: <Indicator>Inbox</Indicator>,
    Input: <Input placeholder="Name" />,
    Label: <Label>Name</Label>,
    Layout: (
      <Layout>
        <Layout.Sidebar.Provider>
          <Layout.Sidebar collapsible="hover">Menu</Layout.Sidebar>
          <Layout.Main>
            <Layout.Header>Top</Layout.Header>
            <Layout.Content>Page</Layout.Content>
            <Layout.Footer size="auto">Foot</Layout.Footer>
          </Layout.Main>
        </Layout.Sidebar.Provider>
      </Layout>
    ),
    LayoutSkeleton: <LayoutSkeleton layout="sidebar" />,
    Lightbox: (
      <Lightbox
        images={[{ alt: 'The beach', id: '1', src: PICTURE }]}
        label="Photos"
        onOpenChange={nothing}
        openImageId="1"
      />
    ),
    List: (
      <List items={PLANS} itemKey="id" renderItem={(plan) => plan.name} />
    ),
    Loaded: (
      <Loaded
        outcome={{
          data: PLANS,
          refreshing: false,
          retry: nothing,
          status: 'success',
        }}
      >
        {(plans) => plans.length}
      </Loaded>
    ),
    Loader: <Loader />,
    LoadingBar: <LoadingBar />,
    LoadingOverlay: <LoadingOverlay visible />,
    MapView: (
      <MapView
        apiKey=""
        itemKey="id"
        itemLabel="name"
        itemPosition={() => ({ latitude: 0, longitude: 0 })}
        items={PLANS}
        label="Shops"
      />
    ),
    MaskInput: <MaskInput mask="999" />,
    Modal: (
      <Modal open>
        <Modal.Header>Edit</Modal.Header>
        <Modal.Body>Fields</Modal.Body>
      </Modal>
    ),
    MoneyText: <MoneyText value={350} />,
    NavigationProvider: (
      <NavigationProvider navigate={nothing}>
        <Button href="/plans">Plans</Button>
      </NavigationProvider>
    ),
    NotificationAlertCard: (
      <NotificationAlertCard
        action={{ href: '/plan', label: 'Pay' }}
        description="The card was refused."
        title="Payment due"
      />
    ),
    NotificationCard: <NotificationCard notification={notifications[0]} />,
    NotificationCenter: <NotificationCenter items={notifications} />,
    NotificationFilter: (
      <NotificationFilter onStatusChange={nothing} status="all" />
    ),
    NotificationList: <NotificationList items={notifications} />,
    NumberInput: <NumberInput defaultValue={2} />,
    NumberText: <NumberText value={1284} />,
    OTPInput: <OTPInput />,
    Page: (
      <Page>
        <Page.Header title="Plans" />
        <Page.Content>List</Page.Content>
      </Page>
    ),
    Pagination: (
      <Pagination
        mode="offset"
        onPageChange={nothing}
        onRowsPerPageChange={nothing}
        page={1}
        rowsPerPage={10}
        total={42}
      />
    ),
    PasswordInput: <PasswordInput />,
    PhoneFrame: (
      <PhoneFrame ariaLabel="The app" statusBar="none">
        Home
      </PhoneFrame>
    ),
    PhoneInput: <PhoneInput />,
    PhoneText: <PhoneText value="+5511987654321" />,
    Popconfirm: (
      <Popconfirm onConfirm={nothing} title="Delete?">
        <Button>Delete</Button>
      </Popconfirm>
    ),
    Popover: (
      <Popover content="Details" open>
        <Button>More</Button>
      </Popover>
    ),
    PortalProvider: <PortalProvider>Page</PortalProvider>,
    Progress: <Progress animateOnView label="Sent" value={40} />,
    Protected: <Protected permissionIds={['plan.edit']}>Edit</Protected>,
    ProtectedProvider: (
      <ProtectedProvider permissions={['plan.edit']}>Page</ProtectedProvider>
    ),
    QrCode: <QrCode label="Open the app" value="https://example.com" />,
    QrScanner: <QrScanner label="Read the tag" onScan={nothing} />,
    Radio: (
      <Radio.Group
        ariaLabel="Plan"
        defaultValue="a"
        items={[{ label: 'A', value: 'a' }]}
      />
    ),
    Rating: <Rating value={4} />,
    Resizable: (
      <Resizable>
        <Resizable.Panel>One</Resizable.Panel>
        <Resizable.Handle />
        <Resizable.Panel>Two</Resizable.Panel>
      </Resizable>
    ),
    Reveal: (
      <Reveal.Group>
        <Reveal effect="zoom">Card</Reveal>
      </Reveal.Group>
    ),
    RichText: <RichText value="**Bring** water" />,
    RichTextInput: <RichTextInput defaultValue="**Bring** water" />,
    Scheduler: (
      <Scheduler
        defaultDate={NOW}
        label="Lessons"
        slots={[
          {
            endsAt: new Date('2026-12-01T16:00:00Z'),
            id: '1',
            startsAt: NOW,
            title: 'Lesson',
          },
        ]}
      />
    ),
    ScopeSwitcher: (
      <ScopeSwitcher
        defaultValue="monthly"
        optionLabel="name"
        optionValue="id"
        options={PLANS}
      />
    ),
    ScrollArea: <ScrollArea>Long</ScrollArea>,
    Search: <Search filter={{ placeholder: 'Search' }} />,
    SegmentedControl: (
      <SegmentedControl
        defaultValue="monthly"
        optionLabel="name"
        optionValue="id"
        options={PLANS}
      />
    ),
    Select: (
      <Select
        defaultValue="monthly"
        mode="single"
        optionLabel="name"
        optionValue="id"
        options={PLANS}
      />
    ),
    Separator: <Separator />,
    Sheet: (
      <Sheet open>
        <Sheet.Header>Edit</Sheet.Header>
        <Sheet.Body>Fields</Sheet.Body>
      </Sheet>
    ),
    SignaturePad: <SignaturePad label="Sign the term" onChange={nothing} />,
    Skeleton: <Skeleton />,
    Slider: <Slider
        ariaLabel="Volume"
        defaultValue={40}
        mode="single"
        orientation="horizontal"
      />,
    SpotlightSearch: (
      <SpotlightSearch
        defaultOpen
        groups={[{ items: [{ id: '1', label: 'Plans' }] }]}
      />
    ),
    Stat: <Stat label="Orders" value={42} />,
    Stepper: (
      <Stepper active={0}>
        <Stepper.Step label="Name">Fields</Stepper.Step>
        <Stepper.Step label="Prices">Fields</Stepper.Step>
      </Stepper>
    ),
    Steps: (
      <Steps animateOnView padded>
        <Steps.Item title="Create the account">Name and place.</Steps.Item>
        <Steps.Item title="Set the prices">By hour.</Steps.Item>
      </Steps>
    ),
    Switch: <Switch label="Active" />,
    Table: (
      <Table
        columns={[{ key: 'name', label: 'Name' }]}
        groupBy={(plan) => plan.place}
        itemKey="id"
        items={PLANS}
        selection="multiple"
      />
    ),
    Tabs: (
      <Tabs defaultValue="one">
        <Tabs.List>
          <Tabs.Trigger value="one">One</Tabs.Trigger>
          <Tabs.Trigger value="two">Two</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="one">First</Tabs.Content>
        <Tabs.Content value="two">Second</Tabs.Content>
      </Tabs>
    ),
    Tag: <Tag>Beach</Tag>,
    TagsInput: <TagsInput defaultValue={['beach']} />,
    TextReveal: (
      <Typography component="h1">
        <TextReveal>
          Your business <br /> <Typography variant="primary">in one place</Typography>
        </TextReveal>
      </Typography>
    ),
    Textarea: <Textarea />,
    TimeInput: <TimeInput defaultValue="14:30" />,
    Timeline: (
      <Timeline animateOnView metaPlacement="left">
        <Timeline.Item meta="14:20" status="done" title="Left the beach" />
      </Timeline>
    ),
    Toast: <Toast />,
    Toggle: <Toggle ariaLabel="Bold">B</Toggle>,
    Tooltip: (
      <Tooltip content="More">
        <Button>?</Button>
      </Tooltip>
    ),
    Tree: <Tree itemKey="id" itemLabel="name" items={PLANS} />,
    TruncatedText: <TruncatedText value="A1B2C3D4E5F6" />,
    TuryMessagesProvider: <TuryMessagesProvider>Page</TuryMessagesProvider>,
    TuryProvider: <TuryProvider>Page</TuryProvider>,
    Typography: <Typography balance>Title</Typography>,
    Unavailable: <Unavailable reason="Not in your plan" />,
    Uploader: (
      <Uploader
        items={[]}
        onCancel={nothing}
        onRemove={nothing}
        onReplace={nothing}
        onRetry={nothing}
        onSelect={nothing}
      />
    ),
  }
}

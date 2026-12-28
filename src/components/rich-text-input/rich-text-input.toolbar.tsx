import { Toolbar } from '@base-ui/react/toolbar'
import type { ChainedCommands, Editor } from '@tiptap/core'
import { useEditorState } from '@tiptap/react'
import { type ReactNode, type Ref, useState } from 'react'

import { Button } from '@/components/button'
import { DropdownMenu } from '@/components/dropdown-menu'
import { Flex } from '@/components/flex'
import { Form } from '@/components/form'
import { Input } from '@/components/input'
import { ComposedPopover } from '@/components/popover/popover.composed'
import { Tooltip } from '@/components/tooltip'
import { useTuryMessages } from '@/components/tury-messages-provider'
import {
  BoldIcon,
  BulletedListIcon,
  ChevronDownIcon,
  ItalicIcon,
  LinkIcon,
  MinusIcon,
  OrderedListIcon,
  QuoteIcon,
  RedoIcon,
  UndoIcon,
  UnlinkIcon,
} from '@/internal/icons'

import {
  setTitle,
  toggleBullets,
  toggleNumbers,
} from './rich-text-input.commands'
import { styles } from './rich-text-input.shared'
import { addressOf } from './rich-text-input.utils'

const ICON_SIZE = 18

type Shortcut = {
  key: string
  modifiers: ('Alt' | 'Mod' | 'Shift')[]
}

const MAC_MODIFIERS = { Alt: '⌥', Mod: '⌘', Shift: '⇧' } as const

const ARIA_MODIFIERS = { Alt: 'Alt', Shift: 'Shift' } as const

function onMac(): boolean {
  return /mac|iphone|ipad/i.test(navigator.platform)
}

/** `⌘⇧7` on a Mac, `Ctrl+Shift+7` elsewhere. */
function shortcutText({ key, modifiers }: Shortcut): string {
  return onMac()
    ? `${modifiers.map((one) => MAC_MODIFIERS[one]).join('')}${key}`
    : [...modifiers.map((one) => (one === 'Mod' ? 'Ctrl' : one)), key].join('+')
}

function ariaShortcut({ key, modifiers }: Shortcut): string {
  const mod = onMac() ? 'Meta' : 'Control'

  return [
    ...modifiers.map((one) => (one === 'Mod' ? mod : ARIA_MODIFIERS[one])),
    key,
  ].join('+')
}

/** A press of the mouse leaves the selection in the text where it was. */
function keepSelection(event: React.MouseEvent) {
  event.preventDefault()
}

function Tool({
  children,
  disabled,
  label,
  onPress,
  pressed,
  shortcut,
}: {
  children: ReactNode
  disabled: boolean
  label: string
  onPress: (byPointer: boolean) => void
  pressed?: boolean
  shortcut?: Shortcut
}) {
  const { tool } = styles()

  return (
    <Tooltip
      content={shortcut ? `${label} (${shortcutText(shortcut)})` : label}
    >
      <Toolbar.Button
        aria-keyshortcuts={shortcut && ariaShortcut(shortcut)}
        aria-label={label}
        aria-pressed={pressed}
        className={tool()}
        disabled={disabled}
        // A press made with the keyboard reports no click count: the focus
        // then stays in the toolbar, where the next press will be.
        onClick={(event) => onPress(event.detail > 0)}
        onMouseDown={keepSelection}
      >
        {children}
      </Toolbar.Button>
    </Tooltip>
  )
}

const PARAGRAPH = 'paragraph'

const LEVELS = [1, 2, 3] as const

function StyleMenu({
  disabled,
  editor,
  level,
}: {
  disabled: boolean
  editor: Editor
  level: number | undefined
}) {
  const labels = useTuryMessages().richTextInput
  const [open, setOpen] = useState(false)
  const { tool, toolStyle, toolStyleName } = styles()
  const current = level ? labels.heading(level) : labels.paragraph

  function handleChange(next: string) {
    const chosen = LEVELS.find((one) => String(one) === next)
    // Back to the text, where the next word goes.
    const chain = editor.chain().focus()

    setOpen(false)

    if (chosen) {
      setTitle(chain, chosen).run()
    } else {
      chain.setParagraph().run()
    }
  }

  return (
    <DropdownMenu onOpenChange={setOpen} open={open}>
      <DropdownMenu.Trigger asChild>
        <Toolbar.Button
          aria-label={`${labels.textStyle}: ${current}`}
          className={tool({ className: toolStyle() })}
          disabled={disabled}
        >
          <span className={toolStyleName()}>{current}</span>
          <ChevronDownIcon aria-hidden size={14} />
        </Toolbar.Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content>
        <DropdownMenu.RadioGroup
          onValueChange={handleChange}
          value={level ? String(level) : PARAGRAPH}
        >
          <DropdownMenu.RadioItem value={PARAGRAPH}>
            {labels.paragraph}
          </DropdownMenu.RadioItem>
          {LEVELS.map((one) => (
            <DropdownMenu.RadioItem key={one} value={String(one)}>
              {labels.heading(one)}
            </DropdownMenu.RadioItem>
          ))}
        </DropdownMenu.RadioGroup>
      </DropdownMenu.Content>
    </DropdownMenu>
  )
}

function LinkForm({
  editor,
  onClose,
}: {
  editor: Editor
  onClose: () => void
}) {
  const messages = useTuryMessages()
  const labels = messages.richTextInput
  const [linked] = useState<string | undefined>(
    () => editor.getAttributes('link').href,
  )
  const [address, setAddress] = useState<string | null>(linked ?? null)
  const [refused, setRefused] = useState(false)

  function handleApply() {
    const href = addressOf(address ?? '')

    if (href === undefined) {
      setRefused(true)

      return
    }

    const chain = editor.chain().focus()

    if (linked === undefined && editor.state.selection.empty) {
      chain
        .insertContent({
          marks: [{ attrs: { href }, type: 'link' }],
          text: address?.trim() ?? href,
          type: 'text',
        })
        .run()
    } else {
      chain.extendMarkRange('link').setLink({ href }).run()
    }

    onClose()
  }

  function handleRemove() {
    editor.chain().focus().extendMarkRange('link').unsetLink().run()
    onClose()
  }

  // Not a <form>, which cannot live inside the screen's own. The focus goes
  // back to the text, and the key must not go with it and break the line.
  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key === 'Enter') {
      event.preventDefault()
      handleApply()
    }
  }

  return (
    <Flex direction="column" gap="md">
      <Form.Field
        error={refused ? labels.linkInvalid : undefined}
        label={labels.linkAddress}
      >
        <Input
          inputMode="url"
          onChange={(next) => {
            setRefused(false)
            setAddress(next)
          }}
          onKeyDown={handleKeyDown}
          placeholder="https://"
          value={address}
        />
      </Form.Field>
      <Flex gap="sm" justify="end">
        {linked === undefined ? null : (
          <Button
            leftSection={<UnlinkIcon size={16} />}
            onClick={handleRemove}
            size="sm"
            variant="ghost"
          >
            {labels.removeLink}
          </Button>
        )}
        <Button onClick={handleApply} size="sm">
          {messages.common.apply}
        </Button>
      </Flex>
    </Flex>
  )
}

/** The buttons that turn a format on and off, in the order they stand. */
const MARKS = [
  {
    Icon: BoldIcon,
    name: 'bold',
    shortcut: { key: 'B', modifiers: ['Mod'] },
    toggle: (chain: ChainedCommands) => chain.toggleBold(),
  },
  {
    Icon: ItalicIcon,
    name: 'italic',
    shortcut: { key: 'I', modifiers: ['Mod'] },
    toggle: (chain: ChainedCommands) => chain.toggleItalic(),
  },
] satisfies Format[]

const BLOCKS = [
  {
    Icon: BulletedListIcon,
    name: 'bulletList',
    shortcut: { key: '8', modifiers: ['Mod', 'Shift'] },
    toggle: toggleBullets,
  },
  {
    Icon: OrderedListIcon,
    name: 'orderedList',
    shortcut: { key: '7', modifiers: ['Mod', 'Shift'] },
    toggle: toggleNumbers,
  },
  {
    Icon: QuoteIcon,
    name: 'quote',
    shortcut: { key: 'B', modifiers: ['Mod', 'Shift'] },
    toggle: (chain: ChainedCommands) => chain.toggleBlockquote(),
  },
] satisfies Format[]

type Format = {
  Icon: typeof BoldIcon
  name: 'bold' | 'bulletList' | 'italic' | 'orderedList' | 'quote'
  shortcut: Shortcut
  toggle: (chain: ChainedCommands) => ChainedCommands
}

const UNDO: Shortcut = { key: 'Z', modifiers: ['Mod'] }

const REDO: Shortcut = { key: 'Z', modifiers: ['Mod', 'Shift'] }

const LINK: Shortcut = { key: 'K', modifiers: ['Mod'] }

export type RichTextInputToolbarProps = {
  contentId: string
  disabled: boolean
  editor: Editor
  linkOpen: boolean
  onLinkOpenChange: (open: boolean) => void
  ref: Ref<HTMLDivElement>
}

export function RichTextInputToolbar({
  contentId,
  disabled,
  editor,
  linkOpen,
  onLinkOpenChange,
  ref,
}: RichTextInputToolbarProps) {
  const labels = useTuryMessages().richTextInput
  const { tool, toolbar, toolbarSeparator } = styles()
  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      bold: current.isActive('bold'),
      bulletList: current.isActive('bulletList'),
      italic: current.isActive('italic'),
      level: LEVELS.find((level) => current.isActive('heading', { level })),
      link: current.isActive('link'),
      orderedList: current.isActive('orderedList'),
      quote: current.isActive('blockquote'),
      redo: current.can().redo(),
      undo: current.can().undo(),
    }),
  })

  function run(
    byPointer: boolean,
    command: (chain: ChainedCommands) => ChainedCommands,
  ) {
    const chain = editor.chain()

    command(byPointer ? chain.focus() : chain).run()
  }

  function renderFormat({ Icon, name, shortcut, toggle }: Format) {
    return (
      <Tool
        disabled={disabled}
        key={name}
        label={labels[name]}
        onPress={(byPointer) => run(byPointer, toggle)}
        pressed={state[name]}
        shortcut={shortcut}
      >
        <Icon aria-hidden size={ICON_SIZE} />
      </Tool>
    )
  }

  return (
    <Toolbar.Root
      aria-controls={contentId}
      aria-label={labels.toolbar}
      className={toolbar()}
      data-testid="rich-text-input-toolbar"
      ref={ref}
    >
      <Tool
        disabled={disabled || !state.undo}
        label={labels.undo}
        onPress={(byPointer) => run(byPointer, (chain) => chain.undo())}
        shortcut={UNDO}
      >
        <UndoIcon aria-hidden size={ICON_SIZE} />
      </Tool>
      <Tool
        disabled={disabled || !state.redo}
        label={labels.redo}
        onPress={(byPointer) => run(byPointer, (chain) => chain.redo())}
        shortcut={REDO}
      >
        <RedoIcon aria-hidden size={ICON_SIZE} />
      </Tool>
      <Toolbar.Separator className={toolbarSeparator()} />
      <StyleMenu disabled={disabled} editor={editor} level={state.level} />
      <Toolbar.Separator className={toolbarSeparator()} />
      {MARKS.map(renderFormat)}
      <Toolbar.Separator className={toolbarSeparator()} />
      {BLOCKS.map(renderFormat)}
      <Toolbar.Separator className={toolbarSeparator()} />
      <Tooltip content={`${labels.link} (${shortcutText(LINK)})`}>
        <ComposedPopover
          align="start"
          asChild
          content={
            <LinkForm editor={editor} onClose={() => onLinkOpenChange(false)} />
          }
          onOpenChange={onLinkOpenChange}
          open={linkOpen}
          popupLabel={labels.link}
          width="md"
        >
          <Toolbar.Button
            aria-keyshortcuts={ariaShortcut(LINK)}
            aria-label={labels.link}
            aria-pressed={state.link}
            className={tool()}
            disabled={disabled}
          >
            <LinkIcon aria-hidden size={ICON_SIZE} />
          </Toolbar.Button>
        </ComposedPopover>
      </Tooltip>
      <Tool
        disabled={disabled}
        label={labels.divider}
        onPress={(byPointer) =>
          run(byPointer, (chain) => chain.setHorizontalRule())
        }
      >
        <MinusIcon aria-hidden size={ICON_SIZE} />
      </Tool>
    </Toolbar.Root>
  )
}

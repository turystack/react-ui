import type { Editor } from '@tiptap/core'
import { Slice } from '@tiptap/pm/model'
import { EditorState } from '@tiptap/pm/state'
import { EditorContent, useEditor } from '@tiptap/react'
import {
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react'

import {
  documentOf,
  markdownIn,
  pastedDocumentOf,
} from './rich-text-input.document'
import { engineOf } from './rich-text-input.engine'
import { cleanPastedHtml } from './rich-text-input.paste'
import { styles } from './rich-text-input.shared'
import type { RichTextInputSurfaceProps } from './rich-text-input.surface'
import { RichTextInputToolbar } from './rich-text-input.toolbar'

/** The string the text came from, and how the editor writes that same text. */
type Origin = {
  value: string
  written: string
}

function originOf(editor: Editor, value: string): Origin {
  return { value, written: markdownIn(editor.state.doc) }
}

/**
 * The editor itself, and the only door to the engine: it is reached by a
 * dynamic import, so a screen without it never downloads it.
 */
export function RichTextInputEditor({
  ariaLabel,
  autoFocus,
  describedBy,
  disabled,
  id: explicitId,
  invalid,
  labelledBy,
  lang,
  onChange,
  placeholder,
  readOnly,
  ref,
  required,
  size,
  testId,
  value,
}: RichTextInputSurfaceProps) {
  const generatedId = useId()
  const id = explicitId ?? generatedId
  const editable = !(disabled || readOnly)
  const { area, content } = styles({ size })
  const toolbarRef = useRef<HTMLDivElement>(null)
  const placeholderRef = useRef(placeholder)
  const [linkOpen, setLinkOpen] = useState(false)
  // The engine keeps the first list of extensions it is given, so what they
  // call reads the latest value from here.
  const [extensions] = useState(() =>
    engineOf({
      openLink: () => setLinkOpen(true),
      placeholder: () => placeholderRef.current ?? '',
      reachToolbar: () =>
        toolbarRef.current
          ?.querySelector<HTMLElement>('button[tabindex="0"]')
          ?.focus(),
    }),
  )
  const originRef = useRef<Origin | null>(null)
  const deliveredRef = useRef(value)

  const className = content()
  const attributes = useMemo(() => {
    const given: Record<string, string | undefined> = {
      'aria-describedby': describedBy,
      'aria-disabled': disabled ? 'true' : undefined,
      'aria-invalid': invalid ? 'true' : undefined,
      'aria-label': ariaLabel,
      'aria-labelledby': labelledBy,
      'aria-multiline': 'true',
      'aria-placeholder': placeholder,
      'aria-readonly': readOnly ? 'true' : undefined,
      'aria-required': required ? 'true' : undefined,
      class: className,
      'data-testid': testId,
      id,
      lang,
      role: 'textbox',
      // Read-only text still takes focus, to be read and copied.
      tabindex: disabled ? '-1' : '0',
    }

    return Object.fromEntries(
      Object.entries(given).filter(
        (entry): entry is [string, string] => entry[1] !== undefined,
      ),
    )
  }, [
    ariaLabel,
    className,
    describedBy,
    disabled,
    id,
    invalid,
    labelledBy,
    lang,
    placeholder,
    readOnly,
    required,
    testId,
  ])

  const editor = useEditor({
    autofocus: autoFocus && editable ? 'end' : false,
    content: documentOf(value),
    editable,
    // Said out loud: where it finds Next, the engine would start without an editor.
    immediatelyRender: true,
    editorProps: {
      attributes,
      clipboardTextParser: (text, _context, plain, view) =>
        // "Paste as plain text" takes every character for itself; the engine
        // does that when nothing is answered here.
        plain
          ? (undefined as unknown as Slice)
          : Slice.maxOpen(
              view.state.schema.nodeFromJSON(pastedDocumentOf(text)).content,
            ),
      transformPastedHTML: cleanPastedHtml,
    },
    extensions,
    // Its few rules are in this package's stylesheet, where a strict content
    // policy lets them be.
    injectCSS: false,
    onUpdate: ({ editor: current }) => deliver(current),
  })

  function deliver(current: Editor) {
    originRef.current ??= originOf(current, deliveredRef.current)

    const written = markdownIn(current.state.doc)
    const next =
      written === originRef.current.written ? originRef.current.value : written

    if (next !== deliveredRef.current) {
      deliveredRef.current = next
      onChange(next === '' ? null : next)
    }
  }

  // Before the first change, so the origin is the text as it was opened.
  useEffect(() => {
    originRef.current ??= originOf(editor, deliveredRef.current)
  }, [editor])

  // A value this editor did not write: another record, a form put back.
  useEffect(() => {
    if (value !== deliveredRef.current) {
      deliveredRef.current = value
      // A new state, not a change to this one: there is nothing to undo in a
      // text just opened, and undoing must never bring the other one back.
      editor.view.updateState(
        EditorState.create({
          doc: editor.schema.nodeFromJSON(documentOf(value)),
          plugins: editor.state.plugins,
        }),
      )
      // The toolbar reads the state again on a transaction.
      editor.view.dispatch(editor.state.tr)
      originRef.current = originOf(editor, value)
    }
  }, [editor, value])

  useEffect(() => {
    editor.setEditable(editable, false)
  }, [editable, editor])

  useEffect(() => {
    if (placeholderRef.current !== placeholder) {
      placeholderRef.current = placeholder
      // The hint is drawn by the engine, which draws again on a transaction.
      editor.view.dispatch(editor.state.tr)
    }
  }, [editor, placeholder])

  useImperativeHandle(
    ref,
    () => ({
      // A form may hold on to a field that left the screen (another tab): as
      // with a native one, focusing it does nothing.
      focus: () => {
        if (!editor.isDestroyed) {
          editor.commands.focus()
        }
      },
    }),
    [editor],
  )

  return (
    <>
      {readOnly ? null : (
        <RichTextInputToolbar
          contentId={id}
          disabled={disabled}
          editor={editor}
          linkOpen={linkOpen}
          onLinkOpenChange={setLinkOpen}
          ref={toolbarRef}
        />
      )}
      <EditorContent
        className={area()}
        editor={editor}
        onKeyDown={(event) => {
          // The app's own Ctrl/Cmd+K is not what a person writing asked for.
          if (
            event.key.toLowerCase() === 'k' &&
            (event.metaKey || event.ctrlKey)
          ) {
            event.stopPropagation()
          }
        }}
      />
    </>
  )
}

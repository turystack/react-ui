import { type ChainedCommands, Extension, type Extensions } from '@tiptap/core'
import { Placeholder } from '@tiptap/extensions'
import { StarterKit } from '@tiptap/starter-kit'

import {
  LINK_REL,
  richTextStyles,
} from '@/components/rich-text/rich-text.shared'
import { safeHref } from '@/components/rich-text/rich-text.utils'

import {
  type RichTextLevel,
  toggleBullets,
  toggleNumbers,
  toggleTitle,
} from './rich-text-input.commands'

const { bold, divider, italic, item, link, paragraph, quote } = richTextStyles()

const HEADING_LEVELS: RichTextLevel[] = [1, 2, 3]

/**
 * What the editor can write, and nothing more: a mark or a node absent here
 * cannot be typed, pasted or undone into the text.
 */
const kit = StarterKit.configure({
  blockquote: { HTMLAttributes: { class: quote() } },
  bold: { HTMLAttributes: { class: bold() } },
  bulletList: { HTMLAttributes: { class: richTextStyles().list() } },
  code: false,
  codeBlock: false,
  dropcursor: { class: 'rich-text-input-drop-cursor', color: 'var(--ring)' },
  horizontalRule: { HTMLAttributes: { class: divider() } },
  italic: { HTMLAttributes: { class: italic() } },
  link: {
    autolink: true,
    defaultProtocol: 'https',
    HTMLAttributes: { class: link(), rel: LINK_REL, target: null },
    isAllowedUri: (address) => safeHref(address) !== undefined,
    openOnClick: false,
    // "art.5" or "shop.co" typed in a sentence is a word, not a link.
    shouldAutoLink: (address) => /^https?:\/\//i.test(address),
  },
  listItem: { HTMLAttributes: { class: item() } },
  orderedList: {
    HTMLAttributes: { class: richTextStyles({ ordered: true }).list() },
  },
  paragraph: { HTMLAttributes: { class: paragraph() } },
  strike: false,
  underline: false,
}).extend({
  addExtensions() {
    const extensions = this.parent?.() as Extensions

    return extensions.map((extension) => {
      if (extension.name === 'heading') {
        return extension.extend({
          parseHTML: () => [
            ...HEADING_LEVELS.map((level) => ({
              attrs: { level },
              tag: `h${level}`,
            })),
            ...['h4', 'h5', 'h6'].map((tag) => ({ attrs: { level: 3 }, tag })),
          ],
          renderHTML: ({
            node,
          }: {
            node: { attrs: Record<string, unknown> }
          }) => {
            const level = node.attrs.level as RichTextLevel

            return [
              `h${level}`,
              {
                class: richTextStyles({ level }).heading(),
                'data-level': level,
              },
              0,
            ]
          },
        })
      }

      // What is typed after a link is not part of it.
      return extension.name === 'link'
        ? extension.extend({ inclusive: () => false })
        : extension
    })
  },
})

/** The keys the engine does not have, answered by the field around it. */
export type EngineKeys = {
  openLink: () => void
  placeholder: () => string
  reachToolbar: () => void
}

export function engineOf(keys: EngineKeys) {
  return [
    kit,
    Placeholder.configure({ placeholder: keys.placeholder }),
    Extension.create({
      addKeyboardShortcuts() {
        const press = (
          command: (chain: ChainedCommands) => ChainedCommands,
        ) => {
          return () => command(this.editor.chain().focus()).run()
        }

        return {
          'Alt-F10': () => {
            keys.reachToolbar()

            return true
          },
          'Mod-Alt-1': press((chain) => toggleTitle(chain, 1)),
          'Mod-Alt-2': press((chain) => toggleTitle(chain, 2)),
          'Mod-Alt-3': press((chain) => toggleTitle(chain, 3)),
          'Mod-k': () => {
            keys.openLink()

            return true
          },
          'Mod-Shift-7': press(toggleNumbers),
          'Mod-Shift-8': press(toggleBullets),
        }
      },
      name: 'richTextInputKeys',
      // Before the engine's own keys for the same formats.
      priority: 1000,
    }),
  ]
}

import { Fragment, type ReactNode } from 'react'

import { axes } from '@/support/utils'

import { LINK_REL, richTextStyles } from './rich-text.shared'
import type { RichTextHeadingLevel, RichTextProps } from './rich-text.types'
import {
  type RichTextBlock,
  type RichTextSpan,
  readRichText,
} from './rich-text.utils'

function renderSpan(span: RichTextSpan, key: number): ReactNode {
  if (span.type === 'break') {
    return <br key={key} />
  }

  const { bold, italic, link } = richTextStyles()
  let content: ReactNode = span.text

  if (span.italic) {
    content = <em className={italic()}>{content}</em>
  }

  if (span.bold) {
    content = <strong className={bold()}>{content}</strong>
  }

  if (span.href === undefined) {
    return <Fragment key={key}>{content}</Fragment>
  }

  const page = /^https?:/i.test(span.href)

  return (
    <a
      className={link()}
      href={span.href}
      key={key}
      rel={LINK_REL}
      target={page ? '_blank' : undefined}
    >
      {content}
    </a>
  )
}

function RichTextBlocks({
  blocks,
  headingLevel,
}: {
  blocks: RichTextBlock[]
  headingLevel: RichTextHeadingLevel
}) {
  return blocks.map((block, key) => {
    switch (block.type) {
      case 'divider': {
        return <hr className={richTextStyles().divider()} key={key} />
      }
      case 'heading': {
        const Heading =
          `h${Math.min(headingLevel + block.level - 1, 6)}` as 'h2'

        return (
          <Heading
            className={richTextStyles({ level: block.level }).heading()}
            data-level={block.level}
            key={key}
          >
            {block.content.map(renderSpan)}
          </Heading>
        )
      }
      case 'list': {
        const { item, list } = richTextStyles({ ordered: block.ordered })
        const items = block.items.map((content, index) => (
          <li className={item()} key={index}>
            <RichTextBlocks blocks={content} headingLevel={headingLevel} />
          </li>
        ))

        return block.ordered ? (
          <ol className={list()} key={key} start={block.start}>
            {items}
          </ol>
        ) : (
          <ul className={list()} key={key}>
            {items}
          </ul>
        )
      }
      case 'quote': {
        return (
          <blockquote className={richTextStyles().quote()} key={key}>
            <RichTextBlocks
              blocks={block.content}
              headingLevel={headingLevel}
            />
          </blockquote>
        )
      }
      default: {
        return (
          <p className={richTextStyles().paragraph()} key={key}>
            {block.content.map(renderSpan)}
          </p>
        )
      }
    }
  })
}

/**
 * Shows a formatted text somebody wrote in a RichTextInput — a description, a
 * policy, a contract — from its Markdown, without loading the editor. A plain
 * text works too: its line breaks stay. Reach for Typography when the words
 * are the interface's own, and for `richTextToPlainText` when the text is only
 * hinted at, in a card or a list.
 */
function RichText({ headingLevel = 2, lang, size, value }: RichTextProps) {
  const blocks = readRichText(value)

  if (blocks.length === 0) {
    return null
  }

  return (
    <div
      className={richTextStyles({ size }).root()}
      {...axes(richTextStyles, { size })}
      data-testid="rich-text"
      lang={lang}
    >
      <RichTextBlocks blocks={blocks} headingLevel={headingLevel} />
    </div>
  )
}

export { RichText }

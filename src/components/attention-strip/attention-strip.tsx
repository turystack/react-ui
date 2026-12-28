import { useId } from 'react'

import { useTuryMessages } from '@/components/tury-messages-provider'
import { axes } from '@/support/utils'

import { styles } from './attention-strip.styles'

import type { AttentionStripProps } from './attention-strip.types'

/**
 * What the reader is being waited on for, one fact per line — or nothing at
 * all when nothing is pending.
 */
function AttentionStrip({ items, title }: AttentionStripProps) {
  const labels = useTuryMessages()
  const titleId = useId()

  if (items.length === 0) {
    return null
  }

  const titled = Boolean(title?.trim())

  const { list, root, title: titleClass } = styles()

  return (
    <section
      aria-labelledby={titleId}
      className={root()}
      data-testid="attention-strip"
    >
      <p className={titleClass()} id={titleId}>
        {titled ? title : labels.attentionStrip.title}
      </p>
      <ul className={list()}>
        {items.map((item) => {
          const tone = item.tone ?? 'warning'
          const slots = styles({
            tone,
          })

          return (
            <li
              className={slots.item()}
              {...axes(styles, {
                tone,
              })}
              data-testid="attention-strip-item"
              key={item.id}
            >
              <span className={slots.value()}>{item.value}</span>
              <span className={slots.label()}>{item.label}</span>
              {item.action === undefined || item.action === null ? null : (
                <span className={slots.action()}>{item.action}</span>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export { AttentionStrip }

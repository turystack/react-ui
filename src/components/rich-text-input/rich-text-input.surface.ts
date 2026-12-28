import type { InputSize } from '@/components/input/input.types'

import type { RichTextInputHandle } from './rich-text-input.types'

/** What the field hands whatever takes the text: the editor, or the plain field. */
export type RichTextInputSurfaceProps = {
  ariaLabel: string | undefined
  autoFocus: boolean
  describedBy: string | undefined
  disabled: boolean
  id: string | undefined
  invalid: boolean | undefined
  labelledBy: string | undefined
  lang: string | undefined
  onChange: (value: string | null) => void
  placeholder: string | undefined
  readOnly: boolean
  ref: React.Ref<RichTextInputHandle> | undefined
  required: boolean
  size: InputSize
  testId: string
  value: string
}

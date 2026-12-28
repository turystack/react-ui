/**
 * RichText
 *
 * Shows a formatted text somebody wrote in a RichTextInput: a product
 * description, an exchange policy, the terms of a shop. It reads the Markdown
 * itself, without loading the editor.
 *
 * Behavior:
 * - value is Markdown, in the subset the editor writes: paragraph, title 1 to
 *   3, bold, italic, bulleted and numbered lists, quote, link and divider
 * - Everything else is text. HTML, a table, code or an image shows as it was
 *   typed; nothing in the value ever becomes markup, so a text written by one
 *   person is safe on another's screen
 * - A single line break is a line break, so a plain text written before the
 *   editor existed keeps its lines, and "1. … 2. …" reads as a numbered list
 *   with the numbers it was written with
 * - A link opens only a web page (in a new tab), an email or a phone number;
 *   any other address leaves the text as it was typed
 * - headingLevel says where the text sits in the page's outline: its first
 *   title is that level and the others follow, whatever they look like
 * - An empty value renders nothing: the empty state is the screen's
 * - `richTextToPlainText` gives the same text without the formatting, for a
 *   preview cut in a few lines
 *
 * Implementation:
 * - rich-text.utils reads the Markdown into blocks and React renders them as
 *   elements; there is no innerHTML anywhere
 * - <RichText value={product.description} />
 * - <RichText headingLevel={3} size="sm" value={policy} lang="en" />
 *
 * Dependencies: none
 */

export type RichTextSize = 'sm' | 'md'

export type RichTextHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6

export type RichTextProps = {
  value: string | null | undefined // Markdown, as RichTextInput delivers it
  size?: RichTextSize // text size: md (default) or sm
  headingLevel?: RichTextHeadingLevel // outline level of the text's first title; default 2
  lang?: string // language of the text, when it is not the page's
}

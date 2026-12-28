/**
 * Separator
 *
 * Visual divider line between content sections.
 * Supports horizontal and vertical orientations.
 *
 * Behavior:
 * - Horizontal: full-width line (height 1px)
 * - Vertical: full-height line (width 1px)
 * - Spacing reserves room around the line, on the axis it divides
 * - Line draws it solid or dotted
 * - Label breaks a horizontal line with a word in its middle ("or"), between
 *   two ways of doing the same thing
 * - Decorative mode: aria-hidden for screen readers (purely visual)
 *
 * Implementation:
 * - Use Base UI Separator for proper ARIA role="separator"
 * - <Separator orientation="horizontal" spacing="md" />
 * - <Separator label="ou" line="dotted" spacing="sm" />
 * - <Flex><SideA /><Separator orientation="vertical" /><SideB /></Flex>
 *
 * Dependencies: @base-ui/react/separator
 */

export type SeparatorOrientation = 'horizontal' | 'vertical'

export type SeparatorSpacing = 'none' | 'sm' | 'md' | 'lg'

export type SeparatorLine = 'solid' | 'dotted'

export type SeparatorProps = {
  decorative?: boolean // if true, drawn but not announced by screen readers
  label?: string // word in the middle of a horizontal line ("or"); none by default
  line?: SeparatorLine // solid (default) or dotted
  orientation?: SeparatorOrientation // line direction
  spacing?: SeparatorSpacing // room reserved around the line
}

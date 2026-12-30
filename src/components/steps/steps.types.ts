/**
 * Steps
 *
 * How something is done, in order: 1, 2, 3, joined by a line. An explanation to
 * read ("How it works"), with nothing active and nothing to press — a flow the
 * person is going through is a Stepper, and what already happened a Timeline.
 *
 * Behavior:
 * - An ordered list, so assistive technology announces the position and the
 *   total; the drawn number is decoration
 * - Side by side from `from` up, in equal columns; stacked below it, where the
 *   line between them is not drawn
 * - The number counts itself, in any arrangement of children; `padded` writes
 *   01, 02, 03
 * - `icon` puts a node in the marker instead of the number
 * - The title is a real heading (`headingLevel`, default 3)
 * - `animateOnView` draws the line when the list comes into view, one stretch
 *   after the other; under reduced motion it is already drawn
 *
 * Implementation:
 * - A CSS counter, so the number is the same on the server and in the browser
 * - <Steps animateOnView padded>
 *     <Steps.Item title="Create the account">Name, place and what you do.</Steps.Item>
 *     <Steps.Item title="Set the prices">…</Steps.Item>
 *   </Steps>
 *
 * Dependencies: none
 */

export type StepsFrom = 'sm' | 'md' | 'lg'

export type StepsHeadingLevel = 2 | 3 | 4 | 5 | 6

export type StepsProps = {
  animateOnView?: boolean // draws the line when it comes into view; default false
  from?: StepsFrom // side by side from this breakpoint; default md
  padded?: boolean // writes 01 instead of 1; default false
}

export type StepsItemProps = {
  headingLevel?: StepsHeadingLevel // the heading the title renders as; default 3
  icon?: React.ReactNode // in the marker instead of the number; a node, never a name
  title: React.ReactNode // what to do (required)
}

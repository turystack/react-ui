/**
 * TextReveal
 *
 * A headline that arrives word by word, out of a blur. For the h1 and h2 of a
 * public page; a paragraph is a Reveal, and a management screen uses neither.
 *
 * Behavior:
 * - It goes inside the text, not around it: the Typography keeps the element,
 *   the size and the colour, and TextReveal only moves the words
 * - Markup inside is kept: a highlighted `<Typography variant="primary">` has
 *   its own words split, and a `<br />` stays where it is. A child that holds
 *   no children of its own (an icon, a NumberText) moves as one word
 * - The text stays text: real words with real spaces, for a search engine, a
 *   screen reader and a copy
 * - Plays once, when the text is in view. With reduced motion, with scripts
 *   off and on paper it is simply there, and it shows by itself if the scripts
 *   take more than 4s
 *
 * Implementation:
 * - Each word is an inline block with its own transition delay
 * - <Typography balance component="h1" size={{ base: '4xl', md: '7xl' }} weight="semibold">
 *     <TextReveal>
 *       Your whole back office <br />
 *       <Typography size="inherit" variant="primary" weight="inherit">in one place</Typography>
 *     </TextReveal>
 *   </Typography>
 *
 * Dependencies: Reveal's timing
 */

import type {
  RevealDelay,
  RevealSpeed,
  RevealStagger,
} from '@/components/reveal'

export type TextRevealProps = {
  children: React.ReactNode // the text, with any markup it has (required)
  delay?: RevealDelay // wait before the first word; default none
  speed?: RevealSpeed // how long each word takes; default normal
  stagger?: RevealStagger // wait between words: 60, 90 or 150ms; default sm
}

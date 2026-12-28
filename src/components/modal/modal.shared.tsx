import { Progress } from '@base-ui/react/progress'
import {
  Children,
  Fragment,
  isValidElement,
  type PropsWithChildren,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useCallback,
  useId,
  useRef,
} from 'react'
import { useTuryMessages } from '@/components/tury-messages-provider'

/**
 * The rail-and-progress layout Modal and Sheet share.
 *
 * Both dialogs can hold a rail — a column beside the header, body and footer
 * — and a progress bar on the footer's top edge. The mechanism is written
 * once, here: lifting the rail out of the children, laying out rail and pane,
 * painting the rail and the bar. It sits in Modal's folder because Modal owns
 * the mechanism and Sheet borrows it. What stays with each dialog is its name.
 * The slot classes (`modal-rail`, `sheet-rail`…) are declared in the dialog's
 * own slot table, beside the utilities below, so a theme reaches each dialog's
 * rail under its own name and the slots table derives them from the right
 * folder. Test ids follow the same name: `modal-rail`, `sheet-rail`.
 */

/**
 * `process.env.NODE_ENV`, not `import.meta.env.DEV`: library mode bakes
 * `import.meta.env.*` into the build, while `process.env` is left for the
 * app's bundler to replace (see Card). Typed here: no Node types are loaded.
 */
declare const process: { env: { NODE_ENV?: string } }

/**
 * What the layout reads from a dialog's rail element — Modal.Rail,
 * Sheet.Rail. Each dialog publishes its own named props and side union.
 */
type DialogRailProps = {
  side?: DialogRailSide
}

/** Which end of the layout the rail sits on. */
type DialogRailSide = 'start' | 'end'

/** The dialog the layout is painted for, as its slot and test-id prefix. */
export type DialogName = 'modal' | 'sheet'

/**
 * The utilities each dialog's slot table writes beside its own slot class.
 *
 * The rail is the `w-56` step of the spacing scale (14rem): wide enough for a
 * vertical stepper's indicator, label and description, narrow enough to leave
 * a wide popup a full form pane. The border faces the pane, so it flips with
 * the side. A rail is a list: Buttons stacked in it start at the left edge in
 * every theme, rather than centring their labels like a lone action. The row
 * clips to the popup's rounding so the rail's tint does not square off its
 * corners.
 *
 * The progress bar sits on the footer's top edge: `-top-px` lays it over the
 * 1px rule of a bordered footer instead of under it. The indicator declares
 * `w-0` because the headless primitive writes its inline width only once it
 * has a value.
 */
export const dialogLayoutUtilities = {
  footerProgress: 'pointer-events-none absolute inset-x-0 -top-px h-[3px]',
  footerProgressIndicator:
    'h-full w-0 bg-primary transition-[width] duration-300 motion-reduce:transition-none',
  footerProgressTrack: 'h-full w-full overflow-hidden',
  layout: 'flex min-h-0 flex-1 flex-row overflow-hidden rounded-[inherit]',
  pane: 'flex min-h-0 min-w-0 flex-1 flex-col',
  rail: 'flex w-56 shrink-0 flex-col gap-4 overflow-y-auto border-border bg-muted/40 p-4',
  railAtEnd: 'border-s',
  railAtStart: 'border-e',
  railContent: 'flex min-w-0 flex-col gap-1 [&_.button]:justify-start',
  // A group after another one is set apart by more than the items inside it.
  railGroup: 'm-0 flex min-w-0 flex-col gap-1 border-0 p-0 not-first:mt-3',
  railGroupLabel: 'px-2.5 pb-1 font-medium text-muted-foreground text-xs',
  railTitle: 'font-heading font-medium text-sm leading-none',
} as const

/** What a keyboard can land on, minus what is switched off. */
const TABBABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable="true"]',
].join(',')

function tabbableIn(element: Element | null | undefined): HTMLElement | null {
  if (!element) {
    return null
  }
  if (element instanceof HTMLElement && element.matches(TABBABLE)) {
    return element
  }
  return element.querySelector<HTMLElement>(TABBABLE)
}

/**
 * Where focus lands when a dialog with a rail opens.
 *
 * Base UI's default is the popup's first tabbable element, which with a rail
 * is the rail's first button: its focus ring then reads as a second selection
 * beside the current one (settings ringing "My profile" while "Billing" is
 * current). So with a rail, the rail's current item decides:
 * - a navigation rail (a `current` Button: `aria-current="page"`, `true`…)
 *   focuses that item — the ring and the selection are the same item, and
 *   the arrows of a settings list start from where the reader is
 * - a wizard rail (a Stepper: `aria-current="step"`) focuses the first
 *   tabbable in the body — the step is where the reader is, the field is
 *   what they came to fill, and the stepper is a Tab away
 * - no current item: the first tabbable in the body
 * and, failing those, the popup itself. Without a rail the default is
 * untouched. Two rails take one rule, so no `initialFocus` prop is published.
 *
 * The browser decides whether that programmatic focus paints a ring: after a
 * click it does not on a button (`:focus-visible` follows the last input
 * modality), after a key it does; a text field always shows its focus.
 */
export function useDialogInitialFocus(name: DialogName): {
  popupRef: RefObject<HTMLDivElement | null>
  initialFocus: () => HTMLElement | true
} {
  const popupRef = useRef<HTMLDivElement | null>(null)
  const initialFocus = useCallback((): HTMLElement | true => {
    const popup = popupRef.current
    const rail = popup?.querySelector(`[data-testid="${name}-rail"]`)
    if (!popup || !rail) {
      return true
    }
    const current = rail.querySelector(
      '[aria-current]:not([aria-current="false"])',
    )
    const inWizard = current?.getAttribute('aria-current') === 'step'
    const body = tabbableIn(popup.querySelector(`[data-testid="${name}-body"]`))
    return (inWizard ? body : (tabbableIn(current) ?? body)) ?? popup
  }, [name])
  return {
    initialFocus,
    popupRef,
  }
}

type DialogLayoutProps = {
  name: DialogName
  rail: unknown // the dialog's rail component, matched by identity
  layoutClass: string
  paneClass: string
}

/**
 * Lays a rail child beside a pane holding every other child, in the order
 * they were written. Without a rail the children are returned untouched, so a
 * dialog without one renders exactly the DOM it always did. An end rail
 * follows the pane in the DOM too, so the reading and tab order match what the
 * eye sees.
 *
 * A dialog has one rail, and it is a direct child: only the first one is
 * lifted, and one wrapped in a Fragment or another component is not seen at
 * all. Outside production both mistakes are reported on the console rather
 * than dropped in silence. Fragments are not unwrapped on purpose: the rail
 * is a layout decision of the dialog, made where the dialog is written.
 */
export function DialogLayout({
  children,
  layoutClass,
  name,
  paneClass,
  rail: railComponent,
}: PropsWithChildren<DialogLayoutProps>) {
  function isRail(
    child: ReactNode,
  ): child is ReactElement<PropsWithChildren<DialogRailProps>> {
    const isElement = isValidElement(child)
    if (!isElement) {
      return false
    }
    return child.type === railComponent
  }

  const childArray = Children.toArray(children)
  const rail = childArray.find(isRail)
  if (process.env.NODE_ENV !== 'production') {
    warnMisplacedRails(childArray, isRail, name)
  }
  if (!rail) {
    return children
  }
  const railAtEnd = rail.props.side === 'end'
  return (
    <div className={layoutClass} data-testid={`${name}-layout`}>
      {!railAtEnd && rail}
      <div className={paneClass} data-testid={`${name}-pane`}>
        {childArray.filter((child) => !isRail(child))}
      </div>
      {railAtEnd && rail}
    </div>
  )
}

/** Says, outside production, why a rail the caller wrote is not drawn. */
function warnMisplacedRails(
  childArray: ReturnType<typeof Children.toArray>,
  isRail: (child: ReactNode) => boolean,
  name: DialogName,
) {
  const dialog = name === 'modal' ? 'Modal' : 'Sheet'
  if (childArray.filter(isRail).length > 1) {
    console.error(
      `${dialog}: more than one ${dialog}.Rail was given; only the first is drawn. A dialog has one rail.`,
    )
  }
  const nested = childArray.some(
    (child) =>
      isValidElement<PropsWithChildren>(child) &&
      child.type === Fragment &&
      Children.toArray(child.props.children).some(isRail),
  )
  if (nested) {
    console.error(
      `${dialog}: a ${dialog}.Rail inside a Fragment is not lifted beside the pane. Write it as a direct child of ${dialog}.`,
    )
  }
}

type DialogRailBodyProps = {
  name: DialogName
  title?: ReactNode
  attributes: Record<`data-${string}`, string> // the rail's published axes
  railClass: string
  railContentClass: string
  railTitleClass: string
}

/** The rail itself: an optional title over the content the caller gave it. */
export function DialogRail({
  attributes,
  children,
  name,
  railClass,
  railContentClass,
  railTitleClass,
  title,
}: PropsWithChildren<DialogRailBodyProps>) {
  return (
    <div className={railClass} {...attributes} data-testid={`${name}-rail`}>
      {title && (
        <div className={railTitleClass} data-testid={`${name}-rail-title`}>
          {title}
        </div>
      )}
      <div className={railContentClass}>{children}</div>
    </div>
  )
}

type DialogRailGroupBodyProps = {
  name: DialogName
  label: ReactNode
  railGroupClass: string
  railGroupLabelClass: string
}

/**
 * A labelled run of rail items ("Account", "Workspace"): a <fieldset> (the
 * native role="group") named by its visible label, so a screen reader says
 * the group before the items in it.
 */
export function DialogRailGroup({
  children,
  label,
  name,
  railGroupClass,
  railGroupLabelClass,
}: PropsWithChildren<DialogRailGroupBodyProps>) {
  const labelId = useId()
  return (
    // A <fieldset> is the native role="group" (as Board's columns); it is
    // named by the visible label rather than a <legend>, whose box would not
    // sit in the rail's column like the items under it.
    <fieldset
      aria-labelledby={labelId}
      className={railGroupClass}
      data-testid={`${name}-rail-group`}
    >
      <div
        className={railGroupLabelClass}
        data-testid={`${name}-rail-group-label`}
        id={labelId}
      >
        {label}
      </div>
      {children}
    </fieldset>
  )
}

type DialogFooterProgressProps = {
  name: DialogName
  progress: number
  progressClass: string
  progressIndicatorClass: string
  progressTrackClass: string
}

/**
 * The footer's bar: a progressbar valued 0–100, named by `common.progress`.
 * A fraction outside 0..1 is clamped rather than drawn past the footer.
 */
export function DialogFooterProgress({
  name,
  progress,
  progressClass,
  progressIndicatorClass,
  progressTrackClass,
}: DialogFooterProgressProps) {
  const labels = useTuryMessages()
  const isNumber = Number.isFinite(progress)
  const fraction = isNumber ? Math.min(Math.max(progress, 0), 1) : 0
  return (
    <Progress.Root
      aria-label={labels.common.progress}
      className={progressClass}
      data-testid={`${name}-footer-progress`}
      value={Math.round(fraction * 100)}
    >
      <Progress.Track className={progressTrackClass}>
        <Progress.Indicator
          className={progressIndicatorClass}
          data-testid={`${name}-footer-progress-indicator`}
        />
      </Progress.Track>
    </Progress.Root>
  )
}

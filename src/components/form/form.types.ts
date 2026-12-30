/**
 * Form
 *
 * Form container with Field and FieldSet sub-components for structured
 * form layouts with labels, descriptions, and error messages.
 *
 * Behavior:
 * - Form.Field wraps an input with label, description, and error display
 * - labelFloating puts the label inside the control: it rests there while the
 *   control is empty and unfocused (standing in for the placeholder, which the
 *   control hides) and floats on focus or once filled. A theme turns it on for
 *   every field through TuryProvider's
 *   `defaults={{ FormField: { labelFloating: true } }}`; an explicit prop wins
 * - Geometry (the component's, never a theme's): floated, the label and the
 *   value — or the placeholder, shown on focus — read as one block centred in
 *   the box: the gap above the label equals the gap under the value, and the
 *   value line starts right under the label. Resting, the label stands centred
 *   in the box, where the value sits in a field that does not float. Both
 *   start where the value text starts (after a left section or a piece) and
 *   never run under a section. The value line never moves between the two, so
 *   the caret does not jump. In a Textarea the resting label sits on the first
 *   line and the floated one right above it, one padding below the border
 * - It is computed from tokens: `--field-height-<size>` (the box),
 *   `--field-inset-<size>` (where text starts), `--field-label-line` and
 *   `--field-value-line` (the two lines). A theme that changes them moves the
 *   label with the value; it writes no label geometry of its own. A theme that
 *   floats labels gives md/lg room for both lines (react-ui's 2.5rem md leaves
 *   2px above and below; Jade's 3.5rem leaves 10px)
 * - A sm control never floats: 2.25rem cannot hold a label and a value on two
 *   lines, so a field asked to float a sm control's label stacks it above the
 *   control instead (the same as a Checkbox)
 * - Every text-like control floats the same way — Input and the fields built on
 *   it, Textarea, Select (single, searchable, multiple), NumberInput,
 *   CurrencyInput, DocumentInput, PhoneInput, Mask/Tags/Date/Time inputs,
 *   ColorPicker. A left section does not hold the label up: it rests after it.
 *   A control whose own piece frames the value (the country, the currency
 *   symbol, the type menu, the steppers, the calendar, the time segments, the
 *   colour swatch) keeps the label floated. A NumberInput centres it over its
 *   centred value. A Checkbox, Radio, Switch, Slider, OTPInput or
 *   SegmentedControl cannot carry it: its label stays stacked above
 * - Floating state is published for themes: `data-label-floating`,
 *   `data-label-resting` and `data-filled` on `.form-field`;
 *   `data-label-floating` on the control's root that hosts the label;
 *   `data-resting` (and `data-multiline` on a textarea) on
 *   `.form-floating-label`. Which controls float is the component's
 *   behaviour, never a theme selector
 * - Error prop renders error message below the field with destructive styling
 * - Form.FieldGroup groups multiple fields in a column layout (e.g. name + surname)
 * - Form.FieldSet groups related fields with a legend and optional tooltip
 * - Form.Field and Form.FieldSet take the same `tooltip` (FormFieldTooltip): a
 *   help button (an Info icon) beside the label or legend opens the full
 *   explanation. The button is a real <button type="button">, reached by Tab,
 *   named by labels.form.helpAbout(label) (labels.form.help with no label),
 *   and sits outside the <label>, so pressing it never moves focus to the
 *   control. The tooltip opens on hover and on keyboard focus; Escape closes it
 * - The explanation is also the accessible description of what it explains:
 *   its text is kept in the DOM (hidden) and its id joins the control's
 *   aria-describedby (between description and error) — the fieldset's for a
 *   FieldSet — so a screen reader hears it on focus without opening anything
 * - The help goes through `tooltip`, never through the label: the rich label
 *   config takes every LabelProps prop but Label's own `tooltip`, whose icon
 *   sits inside the <label> and cannot take focus
 * - With a floating label the label rides inside the control, and the control
 *   keeps the field's whole width. A floating field has no help button and no
 *   tooltip: the `tooltip` text is written on a hint line under the control
 *   (`.form-floating-hint`), after the description, each a
 *   `.form-floating-hint-text` — always visible, and still the control's
 *   accessible description. A field whose label stays stacked (a sm control,
 *   a checkbox) keeps the help button beside the label. The error comes after
 *   the hint line, stacked under it rather than replacing it, so the
 *   explanation stays readable while the error shows
 * - Form stacks its direct children in a column with a vertical rhythm:
 *   gap md (1rem) by default, sm/lg/none on the same scale as Flex — no
 *   wrapping Flex needed to space the fields
 * - Description appears as muted helper text below the input
 * - Form.Field wires its control without the author repeating ids: it
 *   generates an id (useId) and hands it, with the description/error ids
 *   (aria-describedby) and the error state (aria-invalid), to the control
 *   through context. Every control of this package reads it as its default;
 *   an explicit `id`, `aria-describedby` or `aria-invalid` on the control
 *   always wins, and the label follows the id the control actually rendered
 * - Radio/Checkbox groups are not labelable: they are named by the field's
 *   label through aria-labelledby instead (and the label drops its `for`)
 * - A group placed in a Form.FieldSet (outside a labelled Form.Field) is named
 *   by the fieldset's legend the same way; an explicit ariaLabel still wins
 * - A control the field cannot wire (e.g. a native <input>) is labelled by
 *   the `id` it carries as the field's direct child, else by `name`
 *
 * Implementation:
 * - Form renders <form class="flex flex-col"> with onSubmit, an optional id and
 *   gap — the whole contract: no className, style or native form attributes
 *   pass through
 * - An id lets a submit button outside the form submit it: <Button form={id}>
 * - Field renders label (via Label component), children (the input), description, error,
 *   inside a FormFieldContext provider (form.context.ts, internal) read by the
 *   controls through useFormFieldControl
 * - A control that can carry a floating label says so through
 *   useFormFieldControl's `floating` option (whether a value or a piece of its
 *   own fills it, whether it is multiline, its size) and reads back
 *   `labelResting`, `labelFloating` and `floatingLabel`; a control that passes
 *   none keeps the label stacked. The first such control hosts the label in
 *   its own box and hands it its geometry as CSS variables
 *   (`floatingLabelStyle`, form.context.ts): it knows where its text starts
 *   and where its sections are, the field does not. A control the field does
 *   not wire (a native <input>) leaves the label to the field's
 *   `.form-floating-control`, with a md field's geometry. Asked to float, the
 *   field keeps the control in one place in the tree, so the label can move
 *   above it without remounting it
 * - FieldGroup renders a <div> grouping multiple Form.Fields
 * - FieldSet renders <fieldset> with <legend> and Tooltip integration
 * - The help button is one internal part (FormHelp) used by both Field and
 *   FieldSet: Tooltip around the button, plus the hidden explanation by id
 * - <Form onSubmit={handleSubmit}>
 *     <Form.FieldGroup>
 *       <Form.Field label="First name"><Input name="first_name" /></Form.Field>
 *       <Form.Field label="Last name"><Input name="last_name" /></Form.Field>
 *     </Form.FieldGroup>
 *     <Form.Field label="Email" error={errors.email} description="Your work email"
 *       tooltip="Invitations and receipts go to this address">
 *       <Input name="email" placeholder="ana@company.com" />
 *     </Form.Field>
 *     <Form.FieldSet legend="Address" tooltip="Shipping address">
 *       <Input name="street" />
 *     </Form.FieldSet>
 *   </Form>
 *
 * Dependencies: Label component, Tooltip component, ComponentDefaultsProvider
 */

import type { LabelProps } from '@/components/label'
import type { TooltipProps } from '@/components/tooltip'

export type FormGap = 'none' | 'sm' | 'md' | 'lg'

export type FormProps = {
  gap?: FormGap // space between the form's direct children (Flex's scale); default md
  id?: string // the form's id, for a submit button outside it (`<Button form={id}>`)
  noValidate?: boolean // the browser does not check the fields; the form's schema does
  onSubmit?: React.FormEventHandler<HTMLFormElement> // form submission handler
}

export type FormFieldLabelInput =
  | string
  | (Omit<LabelProps, 'tooltip'> & {
      content: string
    })

// The help beside a field's label or a fieldset's legend: its text, or the
// Tooltip config (side, offset, delay) around it.
export type FormFieldTooltip = string | TooltipProps

export type FormFieldProps = {
  label?: FormFieldLabelInput // field label (string or rich label config)
  labelFloating?: boolean // label inside the control (md/lg; a sm control stacks it); a theme defaults it via TuryProvider
  name?: string // legacy label target for a control the field cannot wire; not needed otherwise
  description?: React.ReactNode // helper text below the field
  tooltip?: FormFieldTooltip // help button beside the label with the full explanation
  error?: React.ReactNode // error message (renders in error state)
}

export type FormFieldGroupProps = {
  children: React.ReactNode
}

export type FormFieldSeparatorSurface = 'background' | 'card' | 'transparent'

export type FormFieldSeparatorProps = {
  children?: React.ReactNode // optional label text shown centered on the separator
  surface?: FormFieldSeparatorSurface // background behind the inline label
}

export type FormFieldSetProps = {
  legend?: string // fieldset legend text
  tooltip?: FormFieldTooltip // help button beside the legend with the full explanation
}

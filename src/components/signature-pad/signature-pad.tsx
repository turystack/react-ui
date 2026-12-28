import { UndoIcon } from '@turystack/react-icons'
import {
  type PointerEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'

import { ComposedButton } from '@/components/button/button.composed'
import {
  FormFieldReset,
  useFormFieldControl,
} from '@/components/form/form.context'
import { ComposedInput } from '@/components/input/input.composed'
import {
  DisabledReason,
  describedBy,
} from '@/components/tooltip/tooltip.composed'
import { useTuryMessages } from '@/components/tury-messages-provider'
import { axes } from '@/support/utils'

import { styles } from './signature-pad.styles'
import type {
  SignaturePadProps,
  SignaturePadSignature,
  SignaturePadSize,
} from './signature-pad.types'
import {
  exportPng,
  paintStrokes,
  paintTypedName,
  pointerPressure,
  type SignatureArea,
  type SignatureStroke,
  signatureExportInk,
  strokesSvg,
  typedNameSvg,
} from './signature-pad.utils'

type SignaturePadMode = 'draw' | 'type'

type SignaturePadActiveStroke = {
  pointerId: number
  stroke: SignatureStroke
}

// The pad's height per size, for a layout that has not measured it yet.
const surfaceHeights: Record<SignaturePadSize, number> = {
  lg: 224,
  md: 160,
  sm: 112,
}
const fallbackWidth = 400
const exportPixelRatio = 2
// Points closer than this to the last one add nothing but weight.
const minimumPointDistance = 0.75

function SignaturePad({
  label,
  onChange,
  clearable = true,
  size,
  disabled = false,
  disabledReason,
}: SignaturePadProps) {
  const labels = useTuryMessages()
  const hintId = useId()
  // In a Form.Field the pad is described by the field's description and
  // error and invalid with its error; its own label names it, as a group.
  const fieldControl = useFormFieldControl(
    {},
    {
      labelable: false,
    },
  )
  const [mode, setMode] = useState<SignaturePadMode>('draw')
  const [strokeCount, setStrokeCount] = useState(0)
  const [drawing, setDrawing] = useState(false)
  const [typedName, setTypedName] = useState('')
  const surfaceRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const strokesRef = useRef<SignatureStroke[]>([])
  const activeStrokeRef = useRef<SignaturePadActiveStroke | null>(null)
  // The pad's size when the drawing began: points are kept in it, and a
  // resize scales them from it instead of losing them.
  const referenceAreaRef = useRef<SignatureArea | null>(null)
  const frameRef = useRef<number | null>(null)
  const emissionRef = useRef(0)
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  const blocked = Boolean(disabledReason)
  const inert = disabled || blocked
  const resolvedSize = size ?? 'md'
  const trimmedTypedName = typedName.trim()
  const signed = mode === 'draw' ? strokeCount > 0 : trimmedTypedName !== ''
  const hasContent = strokeCount > 0 || typedName !== ''
  const {
    actions,
    baseline,
    canvas,
    hint,
    placeholder,
    root,
    status,
    surface,
    toolbar,
    typed,
    typedName: typedNameClass,
  } = styles({
    inert,
    invalid: Boolean(fieldControl.invalid),
    size,
  })

  function surfaceArea(): SignatureArea {
    // The surface's inner box, the one the canvas fills (its border aside).
    const measuredWidth = surfaceRef.current?.clientWidth ?? 0
    const measuredHeight = surfaceRef.current?.clientHeight ?? 0

    return {
      height:
        measuredHeight > 0 ? measuredHeight : surfaceHeights[resolvedSize],
      width: measuredWidth > 0 ? measuredWidth : fallbackWidth,
    }
  }

  // How much the stored points shrink to fit the pad as it is now: never
  // grown past the size they were drawn at, so a wider pad does not stretch
  // the signature.
  function drawingScale(area: SignatureArea) {
    const reference = referenceAreaRef.current
    if (!reference) {
      return 1
    }

    return Math.min(
      1,
      area.width / reference.width,
      area.height / reference.height,
    )
  }

  function paint() {
    const canvasElement = canvasRef.current
    if (!canvasElement) {
      return
    }
    const area = surfaceArea()
    const pixelRatio = window.devicePixelRatio || 1
    const bufferWidth = Math.max(1, Math.round(area.width * pixelRatio))
    const bufferHeight = Math.max(1, Math.round(area.height * pixelRatio))
    if (canvasElement.width !== bufferWidth) {
      canvasElement.width = bufferWidth
    }
    if (canvasElement.height !== bufferHeight) {
      canvasElement.height = bufferHeight
    }
    const context = canvasElement.getContext('2d')
    if (!context) {
      return
    }
    const scale = drawingScale(area) * pixelRatio
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.clearRect(0, 0, bufferWidth, bufferHeight)
    context.setTransform(scale, 0, 0, scale, 0, 0)
    // The foreground token, read where it is painted, so the ink follows the
    // scheme the pad is shown in.
    const tokenInk = getComputedStyle(canvasElement).color
    const ink = tokenInk === '' ? signatureExportInk : tokenInk
    const activeStroke = activeStrokeRef.current?.stroke
    paintStrokes(
      context,
      activeStroke ? [...strokesRef.current, activeStroke] : strokesRef.current,
      ink,
    )
  }

  function schedulePaint() {
    if (frameRef.current !== null) {
      return
    }
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = null
      paint()
    })
  }

  // The first paint sizes the buffer; later ones follow the pad's size, the
  // screen's pixel ratio and the theme (its class or style on the root).
  useLayoutEffect(() => {
    paint()
    const surfaceElement = surfaceRef.current
    const resizeObserver = new ResizeObserver(() => schedulePaint())
    if (surfaceElement) {
      resizeObserver.observe(surfaceElement)
    }
    const themeObserver = new MutationObserver(() => schedulePaint())
    themeObserver.observe(document.documentElement, {
      attributeFilter: ['class', 'style', 'data-theme'],
      attributes: true,
    })
    const pixelRatioQuery = window.matchMedia(
      `(resolution: ${window.devicePixelRatio || 1}dppx)`,
    )
    const onPixelRatioChange = () => schedulePaint()
    pixelRatioQuery.addEventListener?.('change', onPixelRatioChange)

    return () => {
      resizeObserver.disconnect()
      themeObserver.disconnect()
      pixelRatioQuery.removeEventListener?.('change', onPixelRatioChange)
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current)
        frameRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    // Only the latest signature is delivered: a PNG still encoding when the
    // next change lands is dropped.
    return () => {
      emissionRef.current += 1
    }
  }, [])

  function emit(
    nextMode: SignaturePadMode,
    strokes: readonly SignatureStroke[],
    name: string,
  ) {
    emissionRef.current += 1
    const emission = emissionRef.current
    const trimmedName = name.trim()
    const empty =
      nextMode === 'draw' ? strokes.length === 0 : trimmedName === ''

    if (empty) {
      onChangeRef.current(null)
      return
    }

    let area: SignatureArea
    let svg: string
    let paintExport: (context: CanvasRenderingContext2D) => void
    if (nextMode === 'draw') {
      area = referenceAreaRef.current ?? surfaceArea()
      svg = strokesSvg(strokes, area)
      paintExport = (context) =>
        paintStrokes(context, strokes, signatureExportInk)
    } else {
      area = surfaceArea()
      svg = typedNameSvg(trimmedName, area)
      paintExport = (context) =>
        paintTypedName(context, trimmedName, area, signatureExportInk)
    }

    void exportPng(area, exportPixelRatio, paintExport).then((png) => {
      if (png === null || emission !== emissionRef.current) {
        return
      }
      const signature: SignaturePadSignature = {
        png,
        svg,
      }
      onChangeRef.current(signature)
    })
  }

  function pointFrom(
    event: {
      clientX: number
      clientY: number
      pointerType: string
      pressure: number
    },
    canvasElement: HTMLCanvasElement,
  ) {
    const rectangle = canvasElement.getBoundingClientRect()
    const scale = drawingScale(surfaceArea())

    return {
      pressure: pointerPressure(event.pointerType, event.pressure),
      x: (event.clientX - rectangle.left) / scale,
      y: (event.clientY - rectangle.top) / scale,
    }
  }

  function handlePointerDown(event: PointerEvent<HTMLCanvasElement>) {
    const secondPointer = activeStrokeRef.current !== null
    const notPrimaryButton = event.pointerType === 'mouse' && event.button !== 0
    if (inert || secondPointer || notPrimaryButton) {
      return
    }
    event.preventDefault()
    const canvasElement = event.currentTarget
    canvasElement.setPointerCapture?.(event.pointerId)
    if (referenceAreaRef.current === null) {
      referenceAreaRef.current = surfaceArea()
    }
    activeStrokeRef.current = {
      pointerId: event.pointerId,
      stroke: [pointFrom(event, canvasElement)],
    }
    setDrawing(true)
    schedulePaint()
  }

  function handlePointerMove(event: PointerEvent<HTMLCanvasElement>) {
    const active = activeStrokeRef.current
    if (!active || active.pointerId !== event.pointerId) {
      return
    }
    const canvasElement = event.currentTarget
    // Coalesced events carry the samples the browser merged into this one —
    // a fast stroke keeps its shape instead of turning into a polygon.
    const samples = event.nativeEvent.getCoalescedEvents?.() ?? []
    const moves = samples.length > 0 ? samples : [event.nativeEvent]
    for (const move of moves) {
      const point = pointFrom(move, canvasElement)
      const last = active.stroke[active.stroke.length - 1]
      const distance = last
        ? Math.hypot(point.x - last.x, point.y - last.y)
        : Number.POSITIVE_INFINITY
      if (distance >= minimumPointDistance) {
        active.stroke.push(point)
      }
    }
    schedulePaint()
  }

  function handlePointerEnd(event: PointerEvent<HTMLCanvasElement>) {
    const active = activeStrokeRef.current
    if (!active || active.pointerId !== event.pointerId) {
      return
    }
    activeStrokeRef.current = null
    strokesRef.current = [...strokesRef.current, active.stroke]
    setDrawing(false)
    setStrokeCount(strokesRef.current.length)
    paint()
    emit('draw', strokesRef.current, typedName)
  }

  function handleUndo() {
    strokesRef.current = strokesRef.current.slice(0, -1)
    if (strokesRef.current.length === 0) {
      referenceAreaRef.current = null
    }
    setStrokeCount(strokesRef.current.length)
    paint()
    emit(mode, strokesRef.current, typedName)
  }

  function handleClear() {
    strokesRef.current = []
    referenceAreaRef.current = null
    setStrokeCount(0)
    setTypedName('')
    paint()
    emit(mode, [], '')
  }

  function handleModeChange() {
    const nextMode: SignaturePadMode = mode === 'draw' ? 'type' : 'draw'
    setMode(nextMode)
    emit(nextMode, strokesRef.current, typedName)
  }

  function handleTypedNameChange(value: string | null) {
    const name = value ?? ''
    setTypedName(name)
    emit('type', strokesRef.current, name)
  }

  const showPlaceholder =
    mode === 'draw' ? strokeCount === 0 && !drawing : trimmedTypedName === ''
  const showTypedName = mode === 'type' && trimmedTypedName !== ''

  // A blocked pad is one tab stop, the group itself: aria-disabled, described
  // by the reason the tooltip shows. Its buttons and field are disabled, so
  // the reason is reached once instead of once per control.
  return (
    <DisabledReason display="block" reason={disabledReason} stable>
      {(a11y) => (
        <fieldset
          {...a11y}
          aria-describedby={describedBy(
            a11y['aria-describedby'],
            hintId,
            fieldControl.describedBy,
          )}
          aria-disabled={inert || undefined}
          aria-invalid={fieldControl.invalid}
          aria-label={label}
          className={root()}
          {...axes(styles, {
            size,
          })}
          data-disabled={inert ? '' : undefined}
          data-mode={mode}
          data-signed={signed ? '' : undefined}
          data-testid="signature-pad-root"
          tabIndex={blocked ? 0 : undefined}
        >
          {/* What is drawn is not readable: the status says whether the pad
              holds a signature, and the typed name has its own field. */}
          <div aria-hidden="true" className={surface()} ref={surfaceRef}>
            <span className={baseline()} />
            {showPlaceholder && (
              <span className={placeholder()}>
                {labels.signaturePad.placeholder}
              </span>
            )}
            <canvas
              className={canvas()}
              data-testid="signature-pad-canvas"
              hidden={mode !== 'draw'}
              onLostPointerCapture={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              ref={canvasRef}
            />
            {showTypedName && (
              <span className={typed()}>{trimmedTypedName}</span>
            )}
          </div>
          <div className={toolbar()}>
            {mode === 'type' && (
              <FormFieldReset>
                <ComposedInput
                  ariaLabel={labels.signaturePad.typedName}
                  autoComplete="name"
                  // Mounted only by pressing "Type your name": the reader
                  // goes on into the field it asked for.
                  autoFocus
                  disabled={inert}
                  onChange={handleTypedNameChange}
                  placeholder={labels.signaturePad.typedName}
                  rootClass={typedNameClass()}
                  size="sm"
                  value={typedName}
                />
              </FormFieldReset>
            )}
            <div className={actions()}>
              <ComposedButton
                className="signature-pad-mode"
                disabled={inert}
                onClick={handleModeChange}
                size="sm"
                variant="ghost"
              >
                {mode === 'draw'
                  ? labels.signaturePad.typeInstead
                  : labels.signaturePad.drawInstead}
              </ComposedButton>
              {mode === 'draw' && (
                <ComposedButton
                  ariaLabel={labels.signaturePad.undo}
                  className="signature-pad-undo"
                  disabled={inert || strokeCount === 0}
                  onClick={handleUndo}
                  size="icon-sm"
                  variant="ghost"
                >
                  <UndoIcon />
                </ComposedButton>
              )}
              {clearable && (
                <ComposedButton
                  className="signature-pad-clear"
                  disabled={inert || !hasContent}
                  onClick={handleClear}
                  size="sm"
                  variant="ghost"
                >
                  {labels.common.clear}
                </ComposedButton>
              )}
            </div>
          </div>
          <span className={hint()} id={hintId}>
            {labels.signaturePad.hint}
          </span>
          <span className={status()} role="status">
            {signed ? labels.signaturePad.signed : labels.signaturePad.empty}
          </span>
        </fieldset>
      )}
    </DisabledReason>
  )
}

export { SignaturePad }

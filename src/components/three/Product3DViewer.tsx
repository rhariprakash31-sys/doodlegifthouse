import { Component, Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react'
import { Box, Eye, Pause, Play, RotateCcw, RotateCw, ZoomIn, ZoomOut } from 'lucide-react'
import {
  PRODUCT_COLOR_VARIATIONS,
  type ViewingAngle,
} from '@/components/three/viewerConstants'
import { PlaceholderVisual } from '@/components/ui/PlaceholderVisual'
import { renderProductMockupCanvas } from '@/features/customizer/canvasRenderer'
import { createDefaultDesignConfig } from '@/features/customizer/editorProfiles'
import type { CustomDesignConfig, Model3DType } from '@/types'

const GlbProductStage = lazy(() => import('./GlbProductStage'))

function detectWebGL(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    return Boolean(
      window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    )
  } catch {
    return false
  }
}

class ViewerErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) return this.props.children ? this.props.fallback : null
    return this.props.children
  }
}

interface MockupFallbackCanvasProps {
  modelType: Model3DType
  label: string
  bodyColor: string
  textureCanvas?: HTMLCanvasElement | null
  designConfig?: CustomDesignConfig
  heightClassName: string
}

function MockupFallbackCanvas({
  modelType,
  label,
  bodyColor,
  textureCanvas,
  designConfig,
  heightClassName,
}: MockupFallbackCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!textureCanvas || !canvasRef.current) return
    const cfg = designConfig ?? createDefaultDesignConfig(modelType)
    renderProductMockupCanvas(canvasRef.current, textureCanvas, cfg)
  }, [textureCanvas, designConfig, modelType, bodyColor])

  if (textureCanvas) {
    return (
      <div className={`relative flex w-full flex-col items-center justify-center bg-ivory-deep p-3 ${heightClassName}`}>
        <canvas
          ref={canvasRef}
          width={760}
          height={580}
          aria-label={`2D Mockup preview for ${label}`}
          className="h-full max-h-full w-auto rounded-2xl object-contain"
        />
        <span className="mt-2 rounded-full bg-white/90 px-3 py-1 text-[10px] font-semibold tracking-wider text-charcoal-soft uppercase">
          2D Product Mockup Fallback (Not a 3D Model)
        </span>
      </div>
    )
  }

  return (
    <div className={`relative w-full ${heightClassName}`}>
      <PlaceholderVisual
        label={`${label} (2D Mockup Fallback)`}
        accentHex={bodyColor === '#faf7f2' ? '#c5a059' : bodyColor}
        aspectClassName="h-full"
      />
    </div>
  )
}

export interface Product3DViewerProps {
  modelType: Model3DType
  label?: string
  initialColor?: string
  initialAngle?: ViewingAngle
  externalAngle?: ViewingAngle
  externalAngleTrigger?: number
  textureCanvas?: HTMLCanvasElement | null
  designConfig?: CustomDesignConfig
  heightClassName?: string
  compactControls?: boolean
}

export function Product3DViewer({
  modelType,
  label = 'Interactive 3D Model',
  initialColor = '#faf7f2',
  initialAngle = 'studio',
  externalAngle,
  externalAngleTrigger = 0,
  textureCanvas,
  designConfig,
  heightClassName = 'h-80 sm:h-[420px]',
  compactControls = false,
}: Product3DViewerProps) {
  const [webglSupported] = useState(detectWebGL)
  const [use2dFallback, setUse2dFallback] = useState(false)
  const [selectedColor, setSelectedColor] = useState<string | null>(null)
  const [angleState, setAngleState] = useState<{
    angle: ViewingAngle
    localCount: number
    extSnapshot: number
  }>({
    angle: initialAngle,
    localCount: 0,
    extSnapshot: externalAngleTrigger,
  })
  const [zoomDelta, setZoomDelta] = useState(0)
  const [zoomTrigger, setZoomTrigger] = useState(0)
  const [autoRotate, setAutoRotate] = useState(true)

  const usingExternal =
    Boolean(externalAngle) &&
    externalAngleTrigger > 0 &&
    externalAngleTrigger !== angleState.extSnapshot
  const viewingAngle = usingExternal && externalAngle ? externalAngle : angleState.angle
  const angleTrigger = angleState.localCount + externalAngleTrigger

  const bodyColor = selectedColor ?? initialColor

  const show3D = webglSupported && !use2dFallback

  const handleResetCamera = () => {
    setAngleState((prev) => ({
      angle: 'studio',
      localCount: prev.localCount + 1,
      extSnapshot: externalAngleTrigger,
    }))
  }

  const handleSelectAngle = (angle: ViewingAngle) => {
    setAngleState((prev) => ({
      angle,
      localCount: prev.localCount + 1,
      extSnapshot: externalAngleTrigger,
    }))
  }

  const handleZoom = (delta: number) => {
    setZoomDelta(delta)
    setZoomTrigger((n) => n + 1)
  }

  const fallbackNode = (
    <MockupFallbackCanvas
      modelType={modelType}
      label={label}
      bodyColor={bodyColor}
      textureCanvas={textureCanvas}
      designConfig={designConfig}
      heightClassName={heightClassName}
    />
  )

  return (
    <div className="w-full max-w-full min-w-0 space-y-3 overflow-hidden">
      <div className="relative w-full overflow-hidden rounded-3xl border border-champagne/30 bg-charcoal shadow-xl">
        {/* Top Overlay Controls */}
        <div className="absolute top-3 right-3 left-3 z-20 flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full border border-white/15 bg-charcoal/80 px-3 py-1 text-[10px] font-semibold tracking-wider text-champagne-light uppercase backdrop-blur-md">
            {show3D ? `GLB 3D • ${modelType}` : '2D Mockup Mode'}
          </span>

          <div className="flex items-center gap-1.5">
            {show3D ? (
              <>
                <button
                  type="button"
                  onClick={() => handleZoom(-0.55)}
                  aria-label="Zoom in 3D view"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-charcoal/80 text-ivory backdrop-blur-md hover:border-champagne"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleZoom(0.55)}
                  aria-label="Zoom out 3D view"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-charcoal/80 text-ivory backdrop-blur-md hover:border-champagne"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setAutoRotate((r) => !r)}
                  aria-label={autoRotate ? 'Pause 360 rotation' : 'Resume 360 rotation'}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-charcoal/80 text-ivory backdrop-blur-md hover:border-champagne"
                >
                  {autoRotate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={handleResetCamera}
                  aria-label="Reset 3D camera"
                  className="inline-flex h-8 items-center gap-1 rounded-full border border-white/15 bg-charcoal/80 px-2.5 text-[10px] font-semibold text-ivory uppercase backdrop-blur-md hover:border-champagne"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              </>
            ) : null}

            {webglSupported ? (
              <button
                type="button"
                onClick={() => setUse2dFallback((prev) => !prev)}
                className="inline-flex h-8 items-center gap-1 rounded-full border border-white/15 bg-charcoal/80 px-3 text-[10px] font-semibold tracking-wider text-champagne-light uppercase backdrop-blur-md hover:border-champagne"
              >
                {show3D ? <Eye className="h-3.5 w-3.5" /> : <Box className="h-3.5 w-3.5" />}
                {show3D ? '2D Fallback' : '3D View'}
              </button>
            ) : null}
          </div>
        </div>

        {show3D ? (
          <div className={`relative w-full touch-none ${heightClassName}`}>
            <ViewerErrorBoundary fallback={fallbackNode}>
              <Suspense
                fallback={
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-charcoal text-xs text-champagne-light">
                    <RotateCw className="h-5 w-5 animate-spin" />
                    <span>Loading {modelType}.glb 3D model...</span>
                  </div>
                }
              >
                <GlbProductStage
                  modelType={modelType}
                  bodyColor={bodyColor}
                  textureCanvas={textureCanvas}
                  viewingAngle={viewingAngle}
                  angleTrigger={angleTrigger}
                  zoomDelta={zoomDelta}
                  zoomTrigger={zoomTrigger}
                  autoRotate={autoRotate}
                />
              </Suspense>
            </ViewerErrorBoundary>

            <div className="pointer-events-none absolute right-3.5 bottom-3 left-3.5 truncate rounded-full border border-white/10 bg-charcoal/80 px-3 py-1 text-[11px] text-ivory/90 backdrop-blur-sm">
              Drag/touch to rotate 360&deg; &bull; Pinch/scroll to zoom &bull; {label}
            </div>
          </div>
        ) : (
          fallbackNode
        )}
      </div>

      {/* Color Variations & Camera Viewing Angles Bar */}
      {!compactControls ? (
        <div className="flex flex-col gap-2.5 rounded-2xl border border-linen bg-white px-3.5 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-0.5 text-[11px] font-semibold tracking-wider text-charcoal-soft uppercase">
              Finish:
            </span>
            {PRODUCT_COLOR_VARIATIONS.map((c) => (
              <button
                key={c.id}
                type="button"
                title={c.label}
                aria-label={`Select product colour ${c.label}`}
                onClick={() => setSelectedColor(c.hex)}
                className={`h-5 w-5 shrink-0 rounded-full border-2 transition ${
                  bodyColor.toLowerCase() === c.hex.toLowerCase()
                    ? 'scale-110 border-charcoal ring-2 ring-champagne'
                    : 'border-linen hover:scale-105'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>

          {show3D ? (
            <div className="flex flex-wrap items-center gap-1">
              <span className="mr-0.5 text-[11px] font-semibold tracking-wider text-charcoal-soft uppercase">
                Angle:
              </span>
              {(['studio', 'front', 'side', 'back', 'top'] as ViewingAngle[]).map((ang) => (
                <button
                  key={ang}
                  type="button"
                  onClick={() => handleSelectAngle(ang)}
                  className={`rounded-full px-2 py-1 text-[11px] font-semibold capitalize transition ${
                    viewingAngle === ang
                      ? 'bg-charcoal text-champagne-light'
                      : 'border border-linen bg-ivory text-charcoal-soft hover:border-champagne'
                  }`}
                >
                  {ang}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

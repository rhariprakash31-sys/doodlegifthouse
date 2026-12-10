import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import Cropper, { type Area } from 'react-easy-crop'
import {
  AlertTriangle,
  Check,
  Download,
  ImagePlus,
  Lock,
  Move,
  RotateCcw,
  RotateCw,
  Save,
  ShoppingBag,
  Sparkles,
  Type,
} from 'lucide-react'
import { Link } from 'react-router'
import { Product3DViewer } from '@/components/three/Product3DViewer'
import {
  createThumbnailDataUrl,
  renderPrintSheetCanvas,
  renderProductMockupCanvas,
} from '@/features/customizer/canvasRenderer'
import {
  createDefaultDesignConfig,
  DESIGN_THEMES,
  EDITOR_PROFILES,
  inferEditorTypeForProduct,
  STUDIO_FONTS,
  TEXT_COLOR_SWATCHES,
} from '@/features/customizer/editorProfiles'
import { useCart } from '@/features/cart/useCart'
import { loadImageElement, validateAndReadCustomerImage } from '@/lib/imageValidation'
import { loadPrivateDesignAssets, savePrivateDesignAssets } from '@/lib/privateDesignStore'
import type {
  ApparelPlacement,
  ApparelSide,
  CameraCutoutStyle,
  CatalogProduct,
  CustomDesignConfig,
  EditorType,
  FrameStyle,
  KeychainShape,
  MugPlacement,
  MugViewSide,
  SavedCustomDesign,
} from '@/types'

interface CustomizerStudioProps {
  product: CatalogProduct
  initialDesign?: SavedCustomDesign
  onDesignSaved?: (design: SavedCustomDesign) => void
}

type PreviewMode = '3d' | 'mockup' | 'crop' | 'print-sheet'

export function CustomizerStudio({
  product,
  initialDesign,
  onDesignSaved,
}: CustomizerStudioProps) {
  const { addItem } = useCart()

  const defaultEditor = initialDesign?.editorType ?? inferEditorTypeForProduct(product)
  const [config, setConfig] = useState<CustomDesignConfig>(
    () => initialDesign?.config ?? createDefaultDesignConfig(defaultEditor),
  )
  const [previewMode, setPreviewMode] = useState<PreviewMode>('3d')

  const [originalImageUrl, setOriginalImageUrl] = useState<string | null>(null)
  const [originalFileName, setOriginalFileName] = useState<string | null>(
    initialDesign?.originalFileName ?? null,
  )
  const [decodedImage, setDecodedImage] = useState<HTMLImageElement | null>(null)
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(null)

  const [uploadError, setUploadError] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [statusBanner, setStatusBanner] = useState<string | null>(null)
  const [savedDesign, setSavedDesign] = useState<SavedCustomDesign | null>(initialDesign ?? null)
  const [addedToCart, setAddedToCart] = useState(false)

  const mockupCanvasRef = useRef<HTMLCanvasElement>(null)
  const printPreviewCanvasRef = useRef<HTMLCanvasElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const profile = EDITOR_PROFILES[config.editorType]

  // Hydrate existing original image if editing a saved cart design
  useEffect(() => {
    if (!initialDesign?.privateStorageKey) return
    let active = true
    loadPrivateDesignAssets(initialDesign.privateStorageKey).then(async (assets) => {
      if (!active || !assets?.originalDataUrl) return
      setOriginalImageUrl(assets.originalDataUrl)
      setOriginalFileName(assets.originalFileName)
      try {
        const img = await loadImageElement(assets.originalDataUrl)
        if (!active) return
        setDecodedImage(img)
        setImageDimensions({ width: img.naturalWidth, height: img.naturalHeight })
      } catch {
        // Ignore decode failure on stale cache
      }
    })
    return () => {
      active = false
    }
  }, [initialDesign?.privateStorageKey])

  // Render high-res print sheet + product mockup whenever config or image updates
  const printSheetCanvas = useMemo(
    () => renderPrintSheetCanvas(decodedImage, config),
    [decodedImage, config],
  )

  useEffect(() => {
    if (previewMode === 'mockup' && mockupCanvasRef.current) {
      renderProductMockupCanvas(mockupCanvasRef.current, printSheetCanvas, config)
    }
    if (previewMode === 'print-sheet' && printPreviewCanvasRef.current) {
      const target = printPreviewCanvasRef.current
      const ctx = target.getContext('2d')
      if (ctx) {
        ctx.clearRect(0, 0, target.width, target.height)
        ctx.fillStyle = '#f5efe6'
        ctx.fillRect(0, 0, target.width, target.height)

        const scale = Math.min(
          (target.width * 0.92) / printSheetCanvas.width,
          (target.height * 0.92) / printSheetCanvas.height,
        )
        const dw = printSheetCanvas.width * scale
        const dh = printSheetCanvas.height * scale
        ctx.drawImage(printSheetCanvas, (target.width - dw) / 2, (target.height - dh) / 2, dw, dh)
      }
    }
  }, [printSheetCanvas, config, previewMode])

  const updateConfig = useCallback(
    <K extends keyof CustomDesignConfig>(key: K, value: CustomDesignConfig[K]) => {
      setConfig((prev) => ({ ...prev, [key]: value }))
      setSavedDesign(null)
    },
    [],
  )

  const handleFileProcess = async (file: File) => {
    setUploadError(null)
    setStatusBanner(null)
    const res = await validateAndReadCustomerImage(file)
    if (!res.ok) {
      setUploadError(res.error)
      return
    }
    try {
      const img = await loadImageElement(res.dataUrl)
      setOriginalImageUrl(res.dataUrl)
      setOriginalFileName(res.fileName)
      setDecodedImage(img)
      setImageDimensions({ width: res.width, height: res.height })
      setConfig((prev) => ({
        ...prev,
        crop: { x: 0, y: 0 },
        zoom: 1,
        rotation: 0,
        croppedAreaPixels: null,
      }))
      setPreviewMode('crop')
      setStatusBanner(`Loaded "${res.fileName}" (${res.width} x ${res.height} px) privately in browser.`)
    } catch {
      setUploadError('Could not render image preview.')
    }
  }

  const handleInputChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) await handleFileProcess(file)
    e.target.value = ''
  }

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) await handleFileProcess(file)
  }

  const handleCropComplete = useCallback((_: Area, croppedAreaPixels: Area) => {
    setConfig((prev) => ({ ...prev, croppedAreaPixels }))
  }, [])

  const handleSwitchEditor = (editorType: EditorType) => {
    setConfig((prev) => ({
      ...createDefaultDesignConfig(editorType),
      primaryText: prev.primaryText,
      secondaryText: prev.secondaryText,
      fontFamily: prev.fontFamily,
      textColor: prev.textColor,
      designTheme: prev.designTheme,
      rotation: prev.rotation,
      zoom: prev.zoom,
      crop: prev.crop,
    }))
    setSavedDesign(null)
  }

  const handleResetDesign = () => {
    setConfig(createDefaultDesignConfig(config.editorType))
    setOriginalImageUrl(null)
    setOriginalFileName(null)
    setDecodedImage(null)
    setImageDimensions(null)
    setUploadError(null)
    setSavedDesign(null)
    setPreviewMode('mockup')
    setStatusBanner('Design reset to studio defaults.')
  }

  const persistDesign = async (): Promise<SavedCustomDesign> => {
    const finalPrintCanvas = renderPrintSheetCanvas(decodedImage, config)
    const printPngDataUrl = finalPrintCanvas.toDataURL('image/png')
    const previewThumbnailUrl = createThumbnailDataUrl(finalPrintCanvas, 420)
    const designId = savedDesign?.designId ?? `dgh-des-${Date.now()}`
    const privateStorageKey = savedDesign?.privateStorageKey ?? `priv-${designId}`

    try {
      await savePrivateDesignAssets(privateStorageKey, {
        originalDataUrl: originalImageUrl,
        originalFileName,
        printPngDataUrl,
        updatedAt: new Date().toISOString(),
      })
    } catch {
      // Private storage fallback if IndexedDB is blocked in strict incognito modes
    }

    const nextDesign: SavedCustomDesign = {
      designId,
      productId: product.id,
      productName: product.name,
      editorType: config.editorType,
      originalFileName,
      hasOriginalImage: Boolean(originalImageUrl),
      previewThumbnailUrl,
      privateStorageKey,
      printDimensions: {
        width: finalPrintCanvas.width,
        height: finalPrintCanvas.height,
      },
      config,
      savedAt: new Date().toISOString(),
    }

    setSavedDesign(nextDesign)
    onDesignSaved?.(nextDesign)
    return nextDesign
  }

  const handleSaveDesign = async () => {
    const saved = await persistDesign()
    setStatusBanner(
      `Design saved privately (${saved.printDimensions.width} x ${saved.printDimensions.height} px print PNG).`,
    )
  }

  const handleDownloadPng = async () => {
    const finalPrintCanvas = renderPrintSheetCanvas(decodedImage, config)
    const dataUrl = finalPrintCanvas.toDataURL('image/png')
    const link = document.createElement('a')
    link.href = dataUrl
    link.download = `${product.slug}-${config.editorType}-print-${finalPrintCanvas.width}x${finalPrintCanvas.height}.png`
    link.click()
    setStatusBanner(
      `Exported ${finalPrintCanvas.width} x ${finalPrintCanvas.height} px print-ready PNG.`,
    )
  }

  const handleAddCustomisedToCart = async () => {
    const saved = await persistDesign()
    const summaryNote = [
      `Editor: ${profile.label}`,
      config.primaryText ? `Text: "${config.primaryText}"` : '',
      config.secondaryText ? `Subtext: "${config.secondaryText}"` : '',
      originalFileName ? `Photo: ${originalFileName}` : 'No photo attached',
      `Design ID: ${saved.designId}`,
    ]
      .filter(Boolean)
      .join(' | ')

    addItem(product, product.minOrderQty, summaryNote, undefined, `${profile.label} Custom`, saved)
    setAddedToCart(true)
    setStatusBanner('Customised product & design configuration added to your Cart.')
    setTimeout(() => setAddedToCart(false), 2200)
  }

  return (
    <section
      id="personalisation-studio"
      className="min-w-0 overflow-hidden rounded-3xl border border-champagne/40 bg-white p-4 shadow-sm sm:p-8"
    >
      <div className="flex min-w-0 flex-col gap-4 border-b border-linen pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 space-y-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.2em] text-champagne-dark uppercase">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            Interactive Personalisation Studio
          </span>
          <h2 className="font-display text-2xl font-semibold text-charcoal sm:text-3xl">
            {config.editorType === defaultEditor
              ? `Customise: ${product.name}`
              : `Customise: ${profile.label}`}
          </h2>
          <p className="text-xs text-charcoal-soft">{profile.printAreaLabel}</p>
        </div>

        {/* Product-Specific Editor Selector */}
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {(Object.keys(EDITOR_PROFILES) as EditorType[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => handleSwitchEditor(key)}
              className={`rounded-full px-3 py-1.5 text-center text-[11px] font-semibold transition ${
                config.editorType === key
                  ? 'bg-charcoal text-champagne-light'
                  : 'border border-linen bg-ivory text-charcoal-soft hover:border-champagne'
              }`}
            >
              {key === 'mobile-case'
                ? 'Mobile Case'
                : key === 'photo-frame'
                  ? 'Photo Frame'
                  : key === 'led-lamp'
                    ? 'LED Lamp'
                    : key === 'tshirt'
                      ? 'T-Shirt'
                      : key.charAt(0).toUpperCase() + key.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid min-w-0 gap-8 lg:grid-cols-12">
        {/* LEFT COLUMN: LIVE PREVIEW / CROPPER / PRINT SHEET */}
        <div className="min-w-0 space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex flex-wrap rounded-full border border-linen bg-ivory p-1">
              {(
                [
                  { id: '3d', label: 'Live 3D GLB' },
                  { id: 'mockup', label: '2D Mockup' },
                  { id: 'crop', label: 'Crop & Reposition' },
                  { id: 'print-sheet', label: 'Print Sheet PNG' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPreviewMode(tab.id)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    previewMode === tab.id
                      ? 'bg-charcoal text-champagne-light shadow-2xs'
                      : 'text-charcoal-soft hover:text-charcoal'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <span className="text-[11px] font-medium text-charcoal-soft">
              Output: {profile.printWidth} &times; {profile.printHeight} px PNG
            </span>
          </div>

          {previewMode === '3d' ? (
            <Product3DViewer
              modelType={config.editorType}
              label={`${profile.label} (Customer Texture Sync)`}
              initialAngle="front"
              textureCanvas={printSheetCanvas}
              designConfig={config}
              heightClassName="h-[340px] sm:h-[460px]"
            />
          ) : (
          <div className="relative overflow-hidden rounded-3xl border border-linen bg-ivory-deep">
            {previewMode === 'mockup' ? (
              <canvas
                ref={mockupCanvasRef}
                width={760}
                height={580}
                aria-label="Personalised product mockup preview"
                className="h-auto w-full touch-none"
              />
            ) : null}

            {previewMode === 'print-sheet' ? (
              <canvas
                ref={printPreviewCanvasRef}
                width={760}
                height={580}
                aria-label="High-resolution flat print layout preview"
                className="h-auto w-full"
              />
            ) : null}

            {previewMode === 'crop' ? (
              <div className="relative h-[380px] w-full touch-none bg-charcoal sm:h-[460px]">
                {originalImageUrl ? (
                  <Cropper
                    image={originalImageUrl}
                    crop={config.crop}
                    zoom={config.zoom}
                    rotation={config.rotation}
                    aspect={profile.aspectRatio}
                    onCropChange={(crop) => updateConfig('crop', crop)}
                    onZoomChange={(zoom) => updateConfig('zoom', zoom)}
                    onRotationChange={(rotation) => updateConfig('rotation', rotation)}
                    onCropComplete={handleCropComplete}
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center p-6 text-center text-ivory/80">
                    <ImagePlus className="h-10 w-10 text-champagne" />
                    <p className="mt-3 text-sm font-medium">Upload a photograph first to crop, zoom, and rotate.</p>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="mt-4 rounded-full bg-champagne px-5 py-2 text-xs font-semibold text-charcoal uppercase"
                    >
                      Choose Photo
                    </button>
                  </div>
                )}
              </div>
            ) : null}
          </div>
          )}

          {/* Product-specific quick view controls right under canvas */}
          {config.editorType === 'mug' ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-linen bg-ivory p-3.5">
              <span className="text-xs font-semibold text-charcoal">Mug Angle &amp; Placement:</span>
              <div className="flex flex-wrap gap-1.5">
                {(['front', 'back', 'wrap'] as MugViewSide[]).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => updateConfig('mugView', v)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                      config.mugView === v
                        ? 'bg-charcoal text-champagne-light'
                        : 'bg-white text-charcoal-soft'
                    }`}
                  >
                    {v === 'wrap' ? 'Full Wrap' : `${v} View`}
                  </button>
                ))}
                {(['left', 'center', 'right', 'full-wrap'] as MugPlacement[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => updateConfig('mugPlacement', p)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium capitalize ${
                      config.mugPlacement === p
                        ? 'border-champagne bg-champagne/20 text-charcoal'
                        : 'border-linen bg-white text-charcoal-soft'
                    }`}
                  >
                    {p.replace('-', ' ')}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {config.editorType === 'mobile-case' ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs">
              <span className="font-semibold text-charcoal">
                Camera Cutout Protection (keep faces outside dashed guard):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'corner-triple', label: 'Corner Island' },
                    { id: 'center-island', label: 'Center Cutout' },
                    { id: 'wide-bar', label: 'Wide Bar' },
                  ] as { id: CameraCutoutStyle; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateConfig('cameraCutout', opt.id)}
                    className={`rounded-full px-3 py-1 font-semibold ${
                      config.cameraCutout === opt.id
                        ? 'bg-charcoal text-champagne-light'
                        : 'border border-linen bg-white text-charcoal-soft'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {config.editorType === 'tshirt' ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-linen bg-ivory p-3.5 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-charcoal">Print Side:</span>
                {(['front', 'back'] as ApparelSide[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => updateConfig('apparelSide', s)}
                    className={`rounded-full px-3 py-1 font-semibold capitalize ${
                      config.apparelSide === s
                        ? 'bg-charcoal text-champagne-light'
                        : 'bg-white text-charcoal-soft'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-semibold text-charcoal">Zone:</span>
                {(
                  [
                    { id: 'center-chest', label: 'Center Chest' },
                    { id: 'left-pocket', label: 'Pocket Crest' },
                    { id: 'full-front', label: 'Full Print' },
                  ] as { id: ApparelPlacement; label: string }[]
                ).map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => updateConfig('apparelPlacement', pl.id)}
                    className={`rounded-full border px-3 py-1 font-medium ${
                      config.apparelPlacement === pl.id
                        ? 'border-champagne bg-champagne/20 text-charcoal'
                        : 'border-linen bg-white text-charcoal-soft'
                    }`}
                  >
                    {pl.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {/* RIGHT COLUMN: CONTROLS */}
        <div className="min-w-0 space-y-5 lg:col-span-5">
          {/* 1. Photo Upload */}
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`rounded-2xl border-2 border-dashed p-5 transition ${
              isDragging ? 'border-champagne bg-champagne/10' : 'border-linen bg-ivory'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={handleInputChange}
              aria-label="Upload customer photo"
              className="hidden"
            />

            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold tracking-wider text-charcoal uppercase">
                  1. Upload Photograph
                </p>
                <p className="text-xs text-charcoal-soft">
                  JPG, JPEG, PNG or WEBP (max 10 MB). Drag &amp; drop or select a file.
                </p>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-charcoal px-4 py-2 text-xs font-semibold text-ivory transition hover:bg-champagne-dark"
              >
                <ImagePlus className="h-3.5 w-3.5 text-champagne-light" />
                {originalImageUrl ? 'Replace' : 'Upload'}
              </button>
            </div>

            {originalFileName && imageDimensions ? (
              <div className="mt-3 flex items-center justify-between rounded-xl bg-white px-3 py-2 text-xs">
                <span className="truncate font-medium text-charcoal">{originalFileName}</span>
                <span className="shrink-0 text-sage-dark">
                  {imageDimensions.width}&times;{imageDimensions.height} px
                </span>
              </div>
            ) : null}

            <p className="mt-3 flex items-center gap-1.5 text-[11px] text-sage-dark">
              <Lock className="h-3.5 w-3.5 shrink-0" />
              Original image stays private in your browser (never publicly exposed).
            </p>

            {uploadError ? (
              <p
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{uploadError}</span>
              </p>
            ) : null}
          </div>

          {/* 2. Crop, Zoom, Rotate & Position */}
          <div className="space-y-3 rounded-2xl border border-linen bg-ivory p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-charcoal uppercase">
                <Move className="h-3.5 w-3.5 text-champagne-dark" />
                2. Zoom, Rotate &amp; Reposition
              </span>
              <button
                type="button"
                onClick={() => {
                  updateConfig('zoom', 1)
                  updateConfig('rotation', 0)
                  updateConfig('imageScale', 1)
                  updateConfig('offsetX', 0)
                  updateConfig('offsetY', 0)
                }}
                className="text-[11px] font-semibold text-champagne-dark hover:underline"
              >
                Center Image
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="flex justify-between text-charcoal-soft">
                  <span>Crop Zoom</span>
                  <span>{config.zoom.toFixed(1)}x</span>
                </span>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.05}
                  value={config.zoom}
                  onChange={(e) => updateConfig('zoom', Number(e.target.value))}
                  className="w-full accent-champagne-dark"
                />
              </label>

              <label className="space-y-1">
                <span className="flex justify-between text-charcoal-soft">
                  <span>Print Scale</span>
                  <span>{Math.round(config.imageScale * 100)}%</span>
                </span>
                <input
                  type="range"
                  min={0.45}
                  max={1.8}
                  step={0.05}
                  value={config.imageScale}
                  onChange={(e) => updateConfig('imageScale', Number(e.target.value))}
                  className="w-full accent-champagne-dark"
                />
              </label>

              <label className="space-y-1">
                <span className="flex justify-between text-charcoal-soft">
                  <span>Move X</span>
                  <span>{config.offsetX}%</span>
                </span>
                <input
                  type="range"
                  min={-50}
                  max={50}
                  step={1}
                  value={config.offsetX}
                  onChange={(e) => updateConfig('offsetX', Number(e.target.value))}
                  className="w-full accent-champagne-dark"
                />
              </label>

              <label className="space-y-1">
                <span className="flex justify-between text-charcoal-soft">
                  <span>Move Y</span>
                  <span>{config.offsetY}%</span>
                </span>
                <input
                  type="range"
                  min={-50}
                  max={50}
                  step={1}
                  value={config.offsetY}
                  onChange={(e) => updateConfig('offsetY', Number(e.target.value))}
                  className="w-full accent-champagne-dark"
                />
              </label>
            </div>

            <div className="flex items-center gap-3 pt-1 text-xs">
              <span className="text-charcoal-soft">Rotate ({config.rotation}&deg;)</span>
              <input
                type="range"
                min={0}
                max={360}
                step={1}
                value={config.rotation}
                onChange={(e) => updateConfig('rotation', Number(e.target.value))}
                className="flex-1 accent-champagne-dark"
              />
              <button
                type="button"
                aria-label="Rotate 90 degrees clockwise"
                onClick={() => updateConfig('rotation', (config.rotation + 90) % 360)}
                className="inline-flex items-center gap-1 rounded-full border border-linen bg-white px-2.5 py-1 font-semibold text-charcoal"
              >
                <RotateCw className="h-3.5 w-3.5" />
                90&deg;
              </button>
            </div>
          </div>

          {/* 3. Names, Text, Font & Colour */}
          <div className="space-y-3 rounded-2xl border border-linen bg-ivory p-4">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-charcoal uppercase">
              <Type className="h-3.5 w-3.5 text-champagne-dark" />
              3. Name, Date &amp; Typography
            </span>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                maxLength={48}
                value={config.primaryText}
                onChange={(e) => updateConfig('primaryText', e.target.value)}
                placeholder="Name or title (e.g. Aarav & Riya)"
                className="rounded-xl border border-linen bg-white px-3 py-2 text-xs text-charcoal focus:border-champagne focus:outline-none"
              />
              <input
                type="text"
                maxLength={48}
                value={config.secondaryText}
                onChange={(e) => updateConfig('secondaryText', e.target.value)}
                placeholder="Date or subtitle (e.g. 09 Dec 2026)"
                className="rounded-xl border border-linen bg-white px-3 py-2 text-xs text-charcoal focus:border-champagne focus:outline-none"
              />
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <select
                aria-label="Select font family"
                value={config.fontFamily}
                onChange={(e) => updateConfig('fontFamily', e.target.value)}
                className="rounded-xl border border-linen bg-white px-3 py-2 text-xs font-medium text-charcoal focus:border-champagne focus:outline-none"
              >
                {STUDIO_FONTS.map((f) => (
                  <option key={f.id} value={f.css}>
                    Font: {f.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Text vertical position"
                value={config.textPosition}
                onChange={(e) => updateConfig('textPosition', e.target.value as 'top' | 'center' | 'bottom')}
                className="rounded-xl border border-linen bg-white px-3 py-2 text-xs font-medium text-charcoal focus:border-champagne focus:outline-none"
              >
                <option value="bottom">Text Position: Bottom</option>
                <option value="center">Text Position: Center</option>
                <option value="top">Text Position: Top</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-1.5">
                {TEXT_COLOR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Select text colour ${hex}`}
                    onClick={() => updateConfig('textColor', hex)}
                    className={`h-6 w-6 rounded-full border-2 transition ${
                      config.textColor.toLowerCase() === hex.toLowerCase()
                        ? 'scale-110 border-charcoal ring-2 ring-champagne'
                        : 'border-linen'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <input
                  type="color"
                  aria-label="Custom text colour"
                  value={config.textColor}
                  onChange={(e) => updateConfig('textColor', e.target.value)}
                  className="h-6 w-8 cursor-pointer rounded border border-linen bg-white p-0"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-charcoal-soft">
                <span>Size</span>
                <input
                  type="range"
                  min={24}
                  max={84}
                  value={config.textSize}
                  onChange={(e) => updateConfig('textSize', Number(e.target.value))}
                  className="w-24 accent-champagne-dark"
                />
              </label>
            </div>
          </div>

          {/* 4. Product Design Themes & Specific Geometry */}
          <div className="space-y-3 rounded-2xl border border-linen bg-ivory p-4">
            <p className="text-xs font-semibold text-charcoal uppercase">4. Design Theme &amp; Product Options</p>
            <div className="flex flex-wrap gap-1.5">
              {DESIGN_THEMES.map((theme) => (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => updateConfig('designTheme', theme.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                    config.designTheme === theme.id
                      ? 'border-charcoal bg-charcoal text-champagne-light'
                      : 'border-linen bg-white text-charcoal'
                  }`}
                >
                  <span
                    className="h-3 w-3 rounded-full border border-black/15"
                    style={{ backgroundColor: theme.bg }}
                  />
                  {theme.label}
                </button>
              ))}
            </div>

            {config.editorType === 'photo-frame' ? (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(
                  [
                    { id: 'champagne-gold', label: 'Champagne Gold Frame' },
                    { id: 'teak-wood', label: 'Teak Wood Frame' },
                    { id: 'slate-stone', label: 'Slate Stone Border' },
                    { id: 'crystal-glass', label: 'Crystal Glass' },
                  ] as { id: FrameStyle; label: string }[]
                ).map((fr) => (
                  <button
                    key={fr.id}
                    type="button"
                    onClick={() => updateConfig('frameStyle', fr.id)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                      config.frameStyle === fr.id
                        ? 'border-champagne bg-champagne/25 text-charcoal'
                        : 'border-linen bg-white text-charcoal-soft'
                    }`}
                  >
                    {fr.label}
                  </button>
                ))}
              </div>
            ) : null}

            {config.editorType === 'keychain' ? (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(
                  [
                    { id: 'rounded-rect', label: 'Rounded Rectangle' },
                    { id: 'circle', label: 'Circle Keychain' },
                    { id: 'heart', label: 'Heart Keychain' },
                  ] as { id: KeychainShape; label: string }[]
                ).map((sh) => (
                  <button
                    key={sh.id}
                    type="button"
                    onClick={() => updateConfig('keychainShape', sh.id)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                      config.keychainShape === sh.id
                        ? 'border-champagne bg-champagne/25 text-charcoal'
                        : 'border-linen bg-white text-charcoal-soft'
                    }`}
                  >
                    {sh.label}
                  </button>
                ))}
              </div>
            ) : null}

            {config.editorType === 'bottle' ? (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(
                  [
                    { id: 'wrap', label: 'Full Cylindrical Wrap' },
                    { id: 'front', label: 'Front Panel Placement' },
                  ] as const
                ).map((bp) => (
                  <button
                    key={bp.id}
                    type="button"
                    onClick={() => updateConfig('bottlePlacement', bp.id)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                      config.bottlePlacement === bp.id
                        ? 'border-champagne bg-champagne/25 text-charcoal'
                        : 'border-linen bg-white text-charcoal-soft'
                    }`}
                  >
                    {bp.label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* 5. Save, Download PNG, Reset & Add to Cart */}
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleResetDesign}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-linen bg-white px-3 py-2.5 text-xs font-semibold text-charcoal hover:bg-ivory-deep"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
              <button
                type="button"
                onClick={handleSaveDesign}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-champagne bg-champagne/20 px-3 py-2.5 text-xs font-semibold text-charcoal hover:bg-champagne/35"
              >
                <Save className="h-3.5 w-3.5 text-champagne-dark" />
                Save Design
              </button>
              <button
                type="button"
                onClick={handleDownloadPng}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-linen bg-white px-3 py-2.5 text-xs font-semibold text-charcoal hover:border-champagne"
              >
                <Download className="h-3.5 w-3.5 text-champagne-dark" />
                PNG Print
              </button>
            </div>

            <button
              type="button"
              onClick={handleAddCustomisedToCart}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-charcoal px-6 py-3.5 text-xs font-semibold tracking-widest text-ivory uppercase transition hover:bg-champagne-dark"
            >
              {addedToCart ? <Check className="h-4 w-4 text-champagne-light" /> : <ShoppingBag className="h-4 w-4 text-champagne-light" />}
              {addedToCart ? 'Custom Design Added to Cart' : 'Add Customised Product to Cart'}
            </button>

            {statusBanner ? (
              <div className="flex items-center justify-between gap-2 rounded-2xl bg-sage-soft px-4 py-2.5 text-xs font-medium text-sage-dark">
                <span>{statusBanner}</span>
                {addedToCart ? (
                  <Link to="/cart" className="shrink-0 font-bold underline">
                    Go to Cart
                  </Link>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  )
}

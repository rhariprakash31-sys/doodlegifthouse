import { DESIGN_THEMES, EDITOR_PROFILES } from '@/features/customizer/editorProfiles'
import type { CameraCutoutStyle, CustomDesignConfig, KeychainShape } from '@/types'

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

function drawHeartPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number): void {
  const topCurveHeight = size * 0.3
  ctx.beginPath()
  ctx.moveTo(cx, cy + topCurveHeight)
  ctx.bezierCurveTo(cx, cy, cx - size / 2, cy, cx - size / 2, cy + topCurveHeight)
  ctx.bezierCurveTo(cx - size / 2, cy + (size + topCurveHeight) / 2, cx, cy + (size + topCurveHeight) / 1.22, cx, cy + size)
  ctx.bezierCurveTo(
    cx,
    cy + (size + topCurveHeight) / 1.22,
    cx + size / 2,
    cy + (size + topCurveHeight) / 2,
    cx + size / 2,
    cy + topCurveHeight,
  )
  ctx.bezierCurveTo(cx + size / 2, cy, cx, cy, cx, cy + topCurveHeight)
  ctx.closePath()
}

export function applyKeychainClip(
  ctx: CanvasRenderingContext2D,
  shape: KeychainShape,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  const cx = x + w / 2
  const cy = y + h / 2
  if (shape === 'circle') {
    ctx.beginPath()
    ctx.arc(cx, cy, Math.min(w, h) / 2, 0, Math.PI * 2)
    ctx.closePath()
  } else if (shape === 'heart') {
    drawHeartPath(ctx, cx, y + h * 0.08, Math.min(w, h) * 0.86)
  } else {
    drawRoundedRectPath(ctx, x, y, w, h, Math.min(w, h) * 0.14)
  }
}

/**
 * Extracts a rotated & cropped sub-canvas from the original image so
 * crop + rotation match react-easy-crop accurately.
 */
function buildCroppedSourceCanvas(
  image: HTMLImageElement,
  config: CustomDesignConfig,
): HTMLCanvasElement {
  const rad = (config.rotation * Math.PI) / 180
  const sin = Math.abs(Math.sin(rad))
  const cos = Math.abs(Math.cos(rad))
  const rotW = Math.max(1, Math.round(image.naturalWidth * cos + image.naturalHeight * sin))
  const rotH = Math.max(1, Math.round(image.naturalWidth * sin + image.naturalHeight * cos))

  const rotCanvas = document.createElement('canvas')
  rotCanvas.width = rotW
  rotCanvas.height = rotH
  const rCtx = rotCanvas.getContext('2d')!
  rCtx.translate(rotW / 2, rotH / 2)
  rCtx.rotate(rad)
  rCtx.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2)

  const crop = config.croppedAreaPixels
  if (!crop || crop.width <= 0 || crop.height <= 0) {
    return rotCanvas
  }

  const out = document.createElement('canvas')
  out.width = Math.max(1, Math.round(crop.width))
  out.height = Math.max(1, Math.round(crop.height))
  const oCtx = out.getContext('2d')!
  oCtx.drawImage(
    rotCanvas,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    0,
    0,
    out.width,
    out.height,
  )
  return out
}

function getImageTargetBox(
  w: number,
  h: number,
  config: CustomDesignConfig,
): { x: number; y: number; w: number; h: number } {
  const padX = w * 0.06
  const padY = h * 0.06

  if (config.editorType === 'mug') {
    if (config.mugPlacement === 'left') {
      return { x: padX, y: padY, w: w * 0.42, h: h - padY * 2 }
    }
    if (config.mugPlacement === 'right') {
      return { x: w * 0.52, y: padY, w: w * 0.42, h: h - padY * 2 }
    }
    if (config.mugPlacement === 'center') {
      return { x: w * 0.24, y: padY, w: w * 0.52, h: h - padY * 2 }
    }
    return { x: 0, y: 0, w, h }
  }

  if (config.editorType === 'bottle' && config.bottlePlacement === 'front') {
    return { x: w * 0.28, y: padY, w: w * 0.44, h: h - padY * 2 }
  }

  if (config.editorType === 'tshirt') {
    if (config.apparelPlacement === 'left-pocket') {
      return { x: w * 0.54, y: h * 0.14, w: w * 0.34, h: h * 0.34 }
    }
    if (config.apparelPlacement === 'center-chest') {
      return { x: w * 0.14, y: h * 0.14, w: w * 0.72, h: h * 0.62 }
    }
    return { x: w * 0.06, y: h * 0.06, w: w * 0.88, h: h * 0.82 }
  }

  if (config.editorType === 'photo-frame') {
    const reserveBottom = config.primaryText || config.secondaryText ? h * 0.18 : 0
    return { x: padX, y: padY, w: w - padX * 2, h: h - padY * 2 - reserveBottom }
  }

  if (config.editorType === 'mobile-case') {
    return { x: 0, y: 0, w, h }
  }

  return { x: padX, y: padY, w: w - padX * 2, h: h - padY * 2 }
}

/**
 * Generates the standalone high-resolution print-ready artwork canvas.
 */
export function renderPrintSheetCanvas(
  image: HTMLImageElement | null,
  config: CustomDesignConfig,
): HTMLCanvasElement {
  const profile = EDITOR_PROFILES[config.editorType]
  const width = profile.printWidth
  const height = profile.printHeight
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height

  const ctx = canvas.getContext('2d')!
  const theme = DESIGN_THEMES.find((t) => t.id === config.designTheme) ?? DESIGN_THEMES[0]

  // Background fill
  ctx.fillStyle = theme.bg
  ctx.fillRect(0, 0, width, height)

  // Subtle decorative border inside theme
  if (config.designTheme !== 'polaroid-classic') {
    ctx.strokeStyle = theme.border
    ctx.lineWidth = Math.max(6, Math.round(Math.min(width, height) * 0.008))
    const inset = Math.round(Math.min(width, height) * 0.025)
    ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2)
  }

  const box = getImageTargetBox(width, height, config)

  if (image) {
    const cropped = buildCroppedSourceCanvas(image, config)
    const scale = Math.max(0.35, Math.min(2.2, config.imageScale))
    const drawW = box.w * scale
    const drawH = box.h * scale
    const centerX = box.x + box.w / 2 + (config.offsetX / 100) * (width * 0.35)
    const centerY = box.y + box.h / 2 + (config.offsetY / 100) * (height * 0.35)

    // Cover-fit cropped canvas into target box cleanly
    const imgRatio = cropped.width / cropped.height
    const boxRatio = drawW / drawH
    let renderW = drawW
    let renderH = drawH
    if (imgRatio > boxRatio) {
      renderH = drawW / imgRatio
    } else {
      renderW = drawH * imgRatio
    }

    ctx.save()
    drawRoundedRectPath(ctx, box.x, box.y, box.w, box.h, config.editorType === 'mobile-case' ? 0 : 28)
    ctx.clip()
    ctx.drawImage(cropped, centerX - renderW / 2, centerY - renderH / 2, renderW, renderH)
    ctx.restore()
  } else {
    // Clean empty print guide placeholder when no photo uploaded yet
    ctx.save()
    ctx.strokeStyle = theme.border
    ctx.setLineDash([18, 14])
    ctx.lineWidth = 4
    drawRoundedRectPath(ctx, box.x, box.y, box.w, box.h, 28)
    ctx.stroke()
    ctx.setLineDash([])
    const hasCustomText = Boolean(config.primaryText.trim() || config.secondaryText.trim())
    const guideY = hasCustomText
      ? config.textPosition === 'top'
        ? box.y + box.h * 0.72
        : box.y + box.h * 0.28
      : box.y + box.h / 2
    ctx.fillStyle = theme.defaultText
    ctx.globalAlpha = hasCustomText ? 0.3 : 0.45
    ctx.font = `600 ${Math.round(Math.min(width, height) * 0.028)}px "Plus Jakarta Sans", sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('UPLOAD PHOTO TO PREVIEW PRINT AREA', box.x + box.w / 2, guideY)
    ctx.restore()
  }

  // Render custom primary text & date/subtitle
  if (config.primaryText.trim() || config.secondaryText.trim()) {
    const scaleFactor = Math.min(width, height) / 1000
    const mainPx = Math.round(config.textSize * scaleFactor * 1.45)
    const subPx = Math.round(mainPx * 0.56)

    let textY = height * 0.87
    if (config.textPosition === 'top') textY = height * 0.13
    else if (config.textPosition === 'center') textY = height * 0.5

    const textX = width / 2

    ctx.save()
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = config.textColor

    // Subtle soft contrast backing strip for readability over photos
    if (image && config.editorType !== 'photo-frame') {
      ctx.save()
      ctx.globalAlpha = 0.65
      ctx.fillStyle = theme.bg
      const stripH = (config.secondaryText ? mainPx + subPx + 36 : mainPx + 28)
      drawRoundedRectPath(ctx, width * 0.12, textY - stripH / 2, width * 0.76, stripH, stripH / 2)
      ctx.fill()
      ctx.restore()
      ctx.fillStyle = config.textColor
    }

    if (config.primaryText.trim()) {
      ctx.font = `700 ${mainPx}px ${config.fontFamily}`
      ctx.fillText(config.primaryText.trim(), textX, config.secondaryText.trim() ? textY - subPx * 0.55 : textY)
    }

    if (config.secondaryText.trim()) {
      ctx.font = `500 ${subPx}px ${config.fontFamily}`
      ctx.fillText(config.secondaryText.trim(), textX, config.primaryText.trim() ? textY + mainPx * 0.58 : textY)
    }
    ctx.restore()
  }

  return canvas
}

export function createThumbnailDataUrl(source: HTMLCanvasElement, maxWidth = 480): string {
  const ratio = source.height / source.width
  const w = Math.min(maxWidth, source.width)
  const h = Math.round(w * ratio)
  const thumb = document.createElement('canvas')
  thumb.width = w
  thumb.height = h
  const ctx = thumb.getContext('2d')!
  ctx.drawImage(source, 0, 0, w, h)
  return thumb.toDataURL('image/png')
}

function drawStudioBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  darkStage = false,
): void {
  if (darkStage) {
    const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.42, 40, w * 0.5, h * 0.5, w * 0.72)
    bgGrad.addColorStop(0, '#2c2924')
    bgGrad.addColorStop(0.6, '#1b1a18')
    bgGrad.addColorStop(1, '#121110')
    ctx.fillStyle = bgGrad
    ctx.fillRect(0, 0, w, h)

    // Illuminated tabletop plane
    const tableGrad = ctx.createLinearGradient(0, h * 0.74, 0, h)
    tableGrad.addColorStop(0, '#24211c')
    tableGrad.addColorStop(1, '#141210')
    ctx.fillStyle = tableGrad
    ctx.fillRect(0, h * 0.74, w, h * 0.26)
    return
  }

  // Soft daylight architectural backdrop + warm ivory marble tabletop
  const wallGrad = ctx.createRadialGradient(w * 0.36, h * 0.28, 30, w * 0.5, h * 0.5, w * 0.78)
  wallGrad.addColorStop(0, '#ffffff')
  wallGrad.addColorStop(0.55, '#f6f2eb')
  wallGrad.addColorStop(1, '#e8e0d5')
  ctx.fillStyle = wallGrad
  ctx.fillRect(0, 0, w, h)

  // Sunlight window diagonal beam
  ctx.save()
  const sunBeam = ctx.createLinearGradient(0, 0, w * 0.7, h * 0.75)
  sunBeam.addColorStop(0, 'rgba(255, 252, 245, 0.42)')
  sunBeam.addColorStop(0.5, 'rgba(255, 249, 238, 0.14)')
  sunBeam.addColorStop(1, 'rgba(255, 255, 255, 0)')
  ctx.fillStyle = sunBeam
  ctx.fillRect(0, 0, w, h)
  ctx.restore()

  // Warm tabletop surface plane
  const tableGrad = ctx.createLinearGradient(0, h * 0.74, 0, h)
  tableGrad.addColorStop(0, 'rgba(232, 224, 212, 0.85)')
  tableGrad.addColorStop(0.12, '#ede6dc')
  tableGrad.addColorStop(1, '#ded4c7')
  ctx.fillStyle = tableGrad
  ctx.fillRect(0, h * 0.74, w, h * 0.26)

  ctx.strokeStyle = 'rgba(205, 194, 178, 0.45)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(0, h * 0.74)
  ctx.lineTo(w, h * 0.74)
  ctx.stroke()
}

function drawContactShadow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  opacity = 0.26,
): void {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.scale(1, ry / Math.max(1, rx))
  const grad = ctx.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx)
  grad.addColorStop(0, `rgba(28, 25, 21, ${opacity})`)
  grad.addColorStop(0.55, `rgba(28, 25, 21, ${opacity * 0.48})`)
  grad.addColorStop(1, 'rgba(28, 25, 21, 0)')
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.arc(0, 0, rx, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function drawCameraCutout(
  ctx: CanvasRenderingContext2D,
  style: CameraCutoutStyle,
  caseX: number,
  caseY: number,
  caseW: number,
  caseH: number,
  showGuides = false,
): void {
  ctx.save()
  let cx = caseX + caseW * 0.09
  let cy = caseY + caseH * 0.045
  let cw = caseW * 0.36
  let ch = caseW * 0.38

  if (style === 'center-island') {
    cx = caseX + caseW * 0.35
    cw = caseW * 0.3
    ch = caseW * 0.3
  } else if (style === 'wide-bar') {
    cx = caseX + caseW * 0.08
    cw = caseW * 0.84
    ch = caseW * 0.23
  }

  // Sculpted anodized camera bump + specular bezel
  ctx.shadowColor = 'rgba(0,0,0,0.38)'
  ctx.shadowBlur = 10
  ctx.shadowOffsetY = 3
  const bumpGrad = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch)
  bumpGrad.addColorStop(0, '#2a2826')
  bumpGrad.addColorStop(1, '#121110')
  ctx.fillStyle = bumpGrad
  drawRoundedRectPath(ctx, cx, cy, cw, ch, 18)
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.shadowOffsetY = 0
  ctx.strokeStyle = 'rgba(197, 160, 89, 0.72)'
  ctx.lineWidth = 2
  ctx.stroke()

  // Multi-lens sapphire glass rings
  const lensR = Math.min(cw, ch) * 0.19
  const lensPositions: Array<[number, number]> =
    style === 'wide-bar'
      ? [
          [cx + cw * 0.2, cy + ch * 0.5],
          [cx + cw * 0.44, cy + ch * 0.5],
          [cx + cw * 0.68, cy + ch * 0.5],
        ]
      : [
          [cx + cw * 0.32, cy + ch * 0.32],
          [cx + cw * 0.68, cy + ch * 0.68],
          [cx + cw * 0.32, cy + ch * 0.7],
        ]

  for (const [lx, ly] of lensPositions) {
    ctx.fillStyle = '#09090b'
    ctx.beginPath()
    ctx.arc(lx, ly, lensR + 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#3f3f46'
    ctx.lineWidth = 2
    ctx.stroke()

    const optic = ctx.createRadialGradient(lx - lensR * 0.3, ly - lensR * 0.3, 1, lx, ly, lensR * 0.75)
    optic.addColorStop(0, '#4f46e5')
    optic.addColorStop(0.55, '#1e1b4b')
    optic.addColorStop(1, '#09090b')
    ctx.fillStyle = optic
    ctx.beginPath()
    ctx.arc(lx, ly, lensR * 0.72, 0, Math.PI * 2)
    ctx.fill()
  }

  // Flash LED ring
  ctx.fillStyle = '#fef3c7'
  ctx.beginPath()
  ctx.arc(
    style === 'wide-bar' ? cx + cw * 0.87 : cx + cw * 0.72,
    style === 'wide-bar' ? cy + ch * 0.5 : cy + ch * 0.3,
    lensR * 0.35,
    0,
    Math.PI * 2,
  )
  ctx.fill()

  if (showGuides) {
    ctx.setLineDash([5, 4])
    ctx.strokeStyle = '#ef4444'
    ctx.lineWidth = 1.5
    drawRoundedRectPath(ctx, cx - 6, cy - 6, cw + 12, ch + 12, 22)
    ctx.stroke()
  }
  ctx.restore()
}

/**
 * Renders a studio-realistic 2D Product Mockup Preview onto an on-screen <canvas>.
 */
export function renderProductMockupCanvas(
  canvas: HTMLCanvasElement,
  printSheet: HTMLCanvasElement,
  config: CustomDesignConfig,
  options: { showGuides?: boolean } = {},
): void {
  const showGuides = Boolean(options.showGuides)
  const ctx = canvas.getContext('2d')!
  const w = canvas.width
  const h = canvas.height

  ctx.clearRect(0, 0, w, h)
  drawStudioBackdrop(ctx, w, h, config.editorType === 'led-lamp')

  if (config.editorType === 'mug') {
    if (config.mugView === 'wrap') {
      const mw = w * 0.86
      const mh = mw * (printSheet.height / printSheet.width)
      const mx = (w - mw) / 2
      const my = (h - mh) / 2
      drawContactShadow(ctx, w / 2, my + mh + 18, mw * 0.52, 20, 0.18)
      ctx.drawImage(printSheet, mx, my, mw, mh)
      ctx.strokeStyle = '#c5a059'
      ctx.lineWidth = 2
      ctx.strokeRect(mx, my, mw, mh)
      return
    }

    const bodyW = w * 0.45
    const bodyH = h * 0.62
    const bx = (w - bodyW) / 2 - (config.mugView === 'front' ? w * 0.045 : -w * 0.045)
    const by = (h - bodyH) / 2 + 12

    // Floor contact shadow under mug + handle
    drawContactShadow(ctx, bx + bodyW * 0.54, by + bodyH + 14, bodyW * 0.72, 24, 0.28)

    // 3D Sculpted Ceramic C-Handle (outer glaze, dark underside, specular gleam)
    ctx.save()
    const handleCx = config.mugView === 'front' ? bx + bodyW - 6 : bx + 6
    const handleCy = by + bodyH * 0.52
    const handleR = bodyH * 0.26
    const startAngle = config.mugView === 'front' ? -Math.PI / 2 : Math.PI / 2
    const endAngle = config.mugView === 'front' ? Math.PI / 2 : (Math.PI * 3) / 2

    ctx.lineCap = 'round'
    ctx.strokeStyle = '#d5ccbf'
    ctx.lineWidth = 30
    ctx.beginPath()
    ctx.arc(handleCx, handleCy + 4, handleR, startAngle, endAngle)
    ctx.stroke()

    ctx.strokeStyle = '#faf7f2'
    ctx.lineWidth = 23
    ctx.beginPath()
    ctx.arc(handleCx, handleCy, handleR, startAngle, endAngle)
    ctx.stroke()

    ctx.strokeStyle = 'rgba(255,255,255,0.82)'
    ctx.lineWidth = 7
    ctx.beginPath()
    ctx.arc(handleCx, handleCy - 2, handleR - 2, startAngle + 0.25, endAngle - 0.25)
    ctx.stroke()
    ctx.restore()

    // Ceramic cylinder body clipped cleanly
    ctx.save()
    drawRoundedRectPath(ctx, bx, by, bodyW, bodyH, 24)
    const baseCeramic = ctx.createLinearGradient(bx, 0, bx + bodyW, 0)
    baseCeramic.addColorStop(0, '#ebe4d8')
    baseCeramic.addColorStop(0.26, '#ffffff')
    baseCeramic.addColorStop(0.74, '#f8f5ef')
    baseCeramic.addColorStop(1, '#ded6c9')
    ctx.fillStyle = baseCeramic
    ctx.fill()
    ctx.clip()

    // Slice wrap artwork proportionally with subtle vertical curve
    const sx =
      config.mugView === 'front'
        ? config.mugPlacement === 'center'
          ? printSheet.width * 0.24
          : 0
        : printSheet.width * 0.48
    const sw = printSheet.width * 0.52
    ctx.drawImage(printSheet, sx, 0, sw, printSheet.height, bx, by + bodyH * 0.09, bodyW, bodyH * 0.82)

    // Specular ceramic studio wrap lighting + ambient bottom shadow
    const specGrad = ctx.createLinearGradient(bx, 0, bx + bodyW, 0)
    specGrad.addColorStop(0, 'rgba(25,22,18,0.22)')
    specGrad.addColorStop(0.18, 'rgba(255,255,255,0.06)')
    specGrad.addColorStop(0.28, 'rgba(255,255,255,0.34)')
    specGrad.addColorStop(0.42, 'rgba(255,255,255,0.03)')
    specGrad.addColorStop(0.84, 'rgba(25,22,18,0.06)')
    specGrad.addColorStop(1, 'rgba(25,22,18,0.26)')
    ctx.fillStyle = specGrad
    ctx.fillRect(bx, by, bodyW, bodyH)

    const vShade = ctx.createLinearGradient(0, by, 0, by + bodyH)
    vShade.addColorStop(0, 'rgba(0,0,0,0.06)')
    vShade.addColorStop(0.1, 'rgba(255,255,255,0)')
    vShade.addColorStop(0.92, 'rgba(0,0,0,0.02)')
    vShade.addColorStop(1, 'rgba(0,0,0,0.12)')
    ctx.fillStyle = vShade
    ctx.fillRect(bx, by, bodyW, bodyH)
    ctx.restore()

    // Realistic Top Rim Ellipse (suggests hollow ceramic interior!)
    ctx.save()
    ctx.fillStyle = '#e7dfd3'
    ctx.beginPath()
    ctx.ellipse(bx + bodyW / 2, by + 8, bodyW * 0.495, 18, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 3
    ctx.stroke()

    // Subtle interior depth gradient
    const innerGrad = ctx.createLinearGradient(0, by - 8, 0, by + 22)
    innerGrad.addColorStop(0, '#cfc4b4')
    innerGrad.addColorStop(1, '#f4efe7')
    ctx.fillStyle = innerGrad
    ctx.beginPath()
    ctx.ellipse(bx + bodyW / 2, by + 9, bodyW * 0.44, 13, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()

    // Crisp rim outline
    ctx.strokeStyle = 'rgba(205, 195, 180, 0.7)'
    ctx.lineWidth = 1.5
    drawRoundedRectPath(ctx, bx, by, bodyW, bodyH, 24)
    ctx.stroke()
    return
  }

  if (config.editorType === 'mobile-case') {
    const caseH = h * 0.84
    const caseW = caseH * (9 / 19)
    const cx = (w - caseW) / 2
    const cy = (h - caseH) / 2

    drawContactShadow(ctx, w / 2, cy + caseH + 14, caseW * 0.65, 16, 0.25)

    // Matte bumper frame + side buttons
    ctx.save()
    ctx.fillStyle = '#1f1d1a'
    ctx.fillRect(cx - 11, cy + caseH * 0.26, 4, 24)
    ctx.fillRect(cx - 11, cy + caseH * 0.34, 4, 24)
    ctx.fillRect(cx + caseW + 7, cy + caseH * 0.28, 4, 34)

    ctx.shadowColor = 'rgba(24, 22, 18, 0.28)'
    ctx.shadowBlur = 24
    ctx.shadowOffsetY = 8
    const frameGrad = ctx.createLinearGradient(cx - 8, cy, cx + caseW + 8, cy + caseH)
    frameGrad.addColorStop(0, '#2a2825')
    frameGrad.addColorStop(1, '#12110f')
    ctx.fillStyle = frameGrad
    drawRoundedRectPath(ctx, cx - 8, cy - 8, caseW + 16, caseH + 16, 42)
    ctx.fill()
    ctx.restore()

    ctx.save()
    drawRoundedRectPath(ctx, cx, cy, caseW, caseH, 34)
    ctx.clip()
    ctx.drawImage(printSheet, cx, cy, caseW, caseH)

    // Subtle glass-back diagonal sheen
    const glassSheen = ctx.createLinearGradient(cx, cy, cx + caseW, cy + caseH * 0.65)
    glassSheen.addColorStop(0, 'rgba(255,255,255,0.16)')
    glassSheen.addColorStop(0.4, 'rgba(255,255,255,0.03)')
    glassSheen.addColorStop(1, 'rgba(0,0,0,0.08)')
    ctx.fillStyle = glassSheen
    ctx.fillRect(cx, cy, caseW, caseH)
    ctx.restore()

    drawCameraCutout(ctx, config.cameraCutout, cx, cy, caseW, caseH, showGuides)
    return
  }

  if (config.editorType === 'photo-frame') {
    const fw = w * 0.68
    const fh = fw * 0.72
    const fx = (w - fw) / 2
    const fy = (h - fh) / 2 - 4

    drawContactShadow(ctx, w / 2, fy + fh + 32, fw * 0.56, 20, 0.24)

    const frameThemes: Record<CustomDesignConfig['frameStyle'], [string, string, string]> = {
      'champagne-gold': ['#dcc083', '#b89246', '#8d6d2e'],
      'teak-wood': ['#825838', '#5c3b22', '#3c2514'],
      'slate-stone': ['#5c5c58', '#3e3e3b', '#262624'],
      'crystal-glass': ['#eef4f7', '#cddae1', '#a5b7c2'],
    }
    const [fLight, fMid, fDark] = frameThemes[config.frameStyle]

    // Outer bevelled moulding
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.28)'
    ctx.shadowBlur = 24
    ctx.shadowOffsetY = 10
    const mGrad = ctx.createLinearGradient(fx - 26, fy - 26, fx + fw + 26, fy + fh + 26)
    mGrad.addColorStop(0, fLight)
    mGrad.addColorStop(0.5, fMid)
    mGrad.addColorStop(1, fDark)
    ctx.fillStyle = mGrad
    drawRoundedRectPath(ctx, fx - 26, fy - 26, fw + 52, fh + 52, 10)
    ctx.fill()
    ctx.restore()

    // Museum ivory matboard
    ctx.fillStyle = '#fcfaf6'
    ctx.fillRect(fx - 10, fy - 10, fw + 20, fh + 20)

    // Artwork print + inner shadow & glass glare reflection
    ctx.save()
    ctx.drawImage(printSheet, fx, fy, fw, fh)
    ctx.strokeStyle = 'rgba(0,0,0,0.16)'
    ctx.lineWidth = 2
    ctx.strokeRect(fx, fy, fw, fh)

    const glare = ctx.createLinearGradient(fx, fy, fx + fw * 0.7, fy + fh * 0.7)
    glare.addColorStop(0, 'rgba(255,255,255,0.18)')
    glare.addColorStop(0.32, 'rgba(255,255,255,0.04)')
    glare.addColorStop(0.35, 'rgba(255,255,255,0)')
    ctx.fillStyle = glare
    ctx.fillRect(fx, fy, fw, fh)
    ctx.restore()
    return
  }

  if (config.editorType === 'cushion') {
    const size = Math.min(w, h) * 0.74
    const cx = (w - size) / 2
    const cy = (h - size) / 2 - 4

    drawContactShadow(ctx, w / 2, cy + size + 16, size * 0.5, 18, 0.25)

    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.2)'
    ctx.shadowBlur = 22
    drawRoundedRectPath(ctx, cx, cy, size, size, 42)
    ctx.fillStyle = '#faf7f2'
    ctx.fill()
    ctx.clip()
    ctx.drawImage(printSheet, cx, cy, size, size)

    // 3D plumped pillow pillowing radial shading
    const seamGrad = ctx.createRadialGradient(w * 0.46, h * 0.44, size * 0.16, w / 2, h / 2, size * 0.72)
    seamGrad.addColorStop(0, 'rgba(255,255,255,0.12)')
    seamGrad.addColorStop(0.65, 'rgba(255,255,255,0)')
    seamGrad.addColorStop(1, 'rgba(20,18,15,0.22)')
    ctx.fillStyle = seamGrad
    ctx.fillRect(cx, cy, size, size)
    ctx.restore()

    // Satin piping trim
    ctx.strokeStyle = '#d4cabd'
    ctx.lineWidth = 4
    drawRoundedRectPath(ctx, cx, cy, size, size, 42)
    ctx.stroke()
    return
  }

  if (config.editorType === 'keychain') {
    const size = Math.min(w, h) * 0.56
    const kx = (w - size) / 2
    const ky = (h - size) / 2 + 30

    drawContactShadow(ctx, w / 2, ky + size + 24, size * 0.44, 14, 0.2)

    // Brushed steel split keyring + jump chain links
    ctx.save()
    ctx.strokeStyle = '#9ca3af'
    ctx.lineWidth = 7
    ctx.beginPath()
    ctx.arc(w / 2, ky - 44, 24, 0, Math.PI * 2)
    ctx.stroke()
    ctx.strokeStyle = '#f3f4f6'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.arc(w / 2 - 2, ky - 46, 23, Math.PI * 0.85, Math.PI * 1.8)
    ctx.stroke()

    ctx.strokeStyle = '#9ca3af'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(w / 2, ky - 20)
    ctx.lineTo(w / 2, ky + 10)
    ctx.stroke()
    ctx.restore()

    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.22)'
    ctx.shadowBlur = 18
    applyKeychainClip(ctx, config.keychainShape, kx, ky, size, size)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
    ctx.restore()

    ctx.save()
    applyKeychainClip(ctx, config.keychainShape, kx, ky, size, size)
    ctx.clip()
    ctx.drawImage(printSheet, kx, ky, size, size)

    const acrylicSheen = ctx.createLinearGradient(kx, ky, kx + size, ky + size * 0.6)
    acrylicSheen.addColorStop(0, 'rgba(255,255,255,0.28)')
    acrylicSheen.addColorStop(0.4, 'rgba(255,255,255,0)')
    ctx.fillStyle = acrylicSheen
    ctx.fillRect(kx, ky, size, size)
    ctx.restore()

    ctx.save()
    applyKeychainClip(ctx, config.keychainShape, kx, ky, size, size)
    ctx.strokeStyle = '#b89246'
    ctx.lineWidth = 4
    ctx.stroke()

    ctx.fillStyle = '#e5e0d7'
    ctx.beginPath()
    ctx.arc(w / 2, ky + size * 0.13, 8, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#9ca3af'
    ctx.lineWidth = 2.5
    ctx.stroke()
    ctx.restore()
    return
  }

  if (config.editorType === 'tshirt') {
    const shirtW = w * 0.7
    const shirtH = h * 0.8
    const sx = (w - shirtW) / 2
    const sy = (h - shirtH) / 2

    drawContactShadow(ctx, w / 2, sy + shirtH + 10, shirtW * 0.4, 14, 0.22)

    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.22)'
    ctx.shadowBlur = 22
    const cottonGrad = ctx.createLinearGradient(sx, sy, sx + shirtW, sy + shirtH)
    cottonGrad.addColorStop(0, '#2a2825')
    cottonGrad.addColorStop(0.5, '#1f1d1a')
    cottonGrad.addColorStop(1, '#141311')
    ctx.fillStyle = cottonGrad
    ctx.beginPath()
    ctx.moveTo(sx + shirtW * 0.26, sy)
    ctx.quadraticCurveTo(sx + shirtW * 0.5, sy + (config.apparelSide === 'front' ? 44 : 18), sx + shirtW * 0.74, sy)
    ctx.lineTo(sx + shirtW, sy + shirtH * 0.24)
    ctx.lineTo(sx + shirtW * 0.85, sy + shirtH * 0.36)
    ctx.lineTo(sx + shirtW * 0.78, sy + shirtH * 0.3)
    ctx.lineTo(sx + shirtW * 0.78, sy + shirtH)
    ctx.lineTo(sx + shirtW * 0.22, sy + shirtH)
    ctx.lineTo(sx + shirtW * 0.22, sy + shirtH * 0.3)
    ctx.lineTo(sx + shirtW * 0.15, sy + shirtH * 0.36)
    ctx.lineTo(sx, sy + shirtH * 0.24)
    ctx.closePath()
    ctx.fill()
    ctx.restore()

    // Collar rib neckline detail
    ctx.save()
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(sx + shirtW * 0.26, sy)
    ctx.quadraticCurveTo(sx + shirtW * 0.5, sy + (config.apparelSide === 'front' ? 44 : 18), sx + shirtW * 0.74, sy)
    ctx.stroke()

    const px = sx + shirtW * 0.31
    const py = sy + shirtH * 0.23
    const pw = shirtW * 0.38
    const ph = pw * (printSheet.height / printSheet.width)
    ctx.drawImage(printSheet, px, py, pw, ph)

    if (showGuides) {
      ctx.strokeStyle = 'rgba(231, 215, 180, 0.72)'
      ctx.setLineDash([5, 4])
      ctx.lineWidth = 1.5
      ctx.strokeRect(px, py, pw, ph)
    }
    ctx.restore()
    return
  }

  if (config.editorType === 'led-lamp') {
    const plateSize = Math.min(w, h) * 0.52
    const px = (w - plateSize) / 2
    const py = h * 0.09

    // Warm golden ambient aura behind glowing acrylic lamp
    const glow = ctx.createRadialGradient(w / 2, py + plateSize * 0.65, 18, w / 2, py + plateSize * 0.55, plateSize * 0.9)
    glow.addColorStop(0, 'rgba(251, 191, 36, 0.32)')
    glow.addColorStop(0.55, 'rgba(245, 158, 11, 0.1)')
    glow.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, w, h)

    drawContactShadow(ctx, w / 2, py + plateSize + 78, plateSize * 0.7, 18, 0.45)

    // Illuminated etched acrylic plate
    ctx.save()
    ctx.shadowColor = 'rgba(251, 191, 36, 0.45)'
    ctx.shadowBlur = 32
    drawRoundedRectPath(ctx, px, py, plateSize, plateSize, 22)
    ctx.fillStyle = '#fcfaf4'
    ctx.fill()
    ctx.clip()
    ctx.drawImage(printSheet, px, py, plateSize, plateSize)

    const edgeGlow = ctx.createLinearGradient(0, py + plateSize, 0, py)
    edgeGlow.addColorStop(0, 'rgba(251, 191, 36, 0.24)')
    edgeGlow.addColorStop(0.35, 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = edgeGlow
    ctx.fillRect(px, py, plateSize, plateSize)
    ctx.restore()

    ctx.strokeStyle = 'rgba(253, 230, 138, 0.7)'
    ctx.lineWidth = 2.5
    drawRoundedRectPath(ctx, px, py, plateSize, plateSize, 22)
    ctx.stroke()

    // Glowing LED slot + dark walnut lamp base
    ctx.fillStyle = '#fbbf24'
    drawRoundedRectPath(ctx, w / 2 - plateSize * 0.42, py + plateSize + 2, plateSize * 0.84, 9, 4)
    ctx.fill()

    const woodGrad = ctx.createLinearGradient(w / 2 - plateSize * 0.56, 0, w / 2 + plateSize * 0.56, 0)
    woodGrad.addColorStop(0, '#3a2417')
    woodGrad.addColorStop(0.5, '#593722')
    woodGrad.addColorStop(1, '#2c1b10')
    ctx.fillStyle = woodGrad
    drawRoundedRectPath(ctx, w / 2 - plateSize * 0.56, py + plateSize + 10, plateSize * 1.12, 60, 18)
    ctx.fill()
    return
  }

  // BOTTLE cylindrical studio mockup
  const bw = w * 0.34
  const bh = h * 0.7
  const bx = (w - bw) / 2
  const by = (h - bh) / 2 + 22

  drawContactShadow(ctx, w / 2, by + bh + 12, bw * 0.65, 16, 0.25)

  // Matte black sipper cap + chrome collar
  ctx.fillStyle = '#1f1d1a'
  drawRoundedRectPath(ctx, bx + bw * 0.26, by - 40, bw * 0.48, 36, 10)
  ctx.fill()
  const collarGrad = ctx.createLinearGradient(bx + bw * 0.24, 0, bx + bw * 0.76, 0)
  collarGrad.addColorStop(0, '#9ca3af')
  collarGrad.addColorStop(0.5, '#f3f4f6')
  collarGrad.addColorStop(1, '#6b7280')
  ctx.fillStyle = collarGrad
  drawRoundedRectPath(ctx, bx + bw * 0.22, by - 10, bw * 0.56, 12, 4)
  ctx.fill()

  ctx.save()
  drawRoundedRectPath(ctx, bx, by, bw, bh, 26)
  ctx.fillStyle = '#faf7f2'
  ctx.fill()
  ctx.clip()
  ctx.drawImage(printSheet, bx, by + bh * 0.16, bw, bh * 0.74)

  const cylGrad = ctx.createLinearGradient(bx, 0, bx + bw, 0)
  cylGrad.addColorStop(0, 'rgba(0,0,0,0.24)')
  cylGrad.addColorStop(0.24, 'rgba(255,255,255,0.34)')
  cylGrad.addColorStop(0.45, 'rgba(255,255,255,0.04)')
  cylGrad.addColorStop(0.85, 'rgba(0,0,0,0.08)')
  cylGrad.addColorStop(1, 'rgba(0,0,0,0.26)')
  ctx.fillStyle = cylGrad
  ctx.fillRect(bx, by, bw, bh)
  ctx.restore()

  ctx.strokeStyle = 'rgba(180, 172, 160, 0.8)'
  ctx.lineWidth = 1.5
  drawRoundedRectPath(ctx, bx, by, bw, bh, 26)
  ctx.stroke()
}

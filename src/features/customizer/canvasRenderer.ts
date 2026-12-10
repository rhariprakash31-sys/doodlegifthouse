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

function drawCameraCutout(
  ctx: CanvasRenderingContext2D,
  style: CameraCutoutStyle,
  caseX: number,
  caseY: number,
  caseW: number,
  caseH: number,
): void {
  ctx.save()
  let cx = caseX + caseW * 0.09
  let cy = caseY + caseH * 0.045
  let cw = caseW * 0.34
  let ch = caseW * 0.36

  if (style === 'center-island') {
    cx = caseX + caseW * 0.36
    cw = caseW * 0.28
    ch = caseW * 0.28
  } else if (style === 'wide-bar') {
    cx = caseX + caseW * 0.08
    cw = caseW * 0.84
    ch = caseW * 0.22
  }

  // Camera cutout shadow & housing
  ctx.fillStyle = '#141311'
  drawRoundedRectPath(ctx, cx, cy, cw, ch, 16)
  ctx.fill()
  ctx.strokeStyle = '#c5a059'
  ctx.lineWidth = 2
  ctx.stroke()

  // Lenses
  ctx.fillStyle = '#2d2b27'
  const lensR = Math.min(cw, ch) * 0.18
  ctx.beginPath()
  ctx.arc(cx + cw * 0.32, cy + ch * 0.35, lensR, 0, Math.PI * 2)
  ctx.arc(cx + cw * 0.68, cy + ch * 0.65, lensR, 0, Math.PI * 2)
  ctx.fill()

  // Protective red/gold dashed safe zone guard
  ctx.setLineDash([5, 4])
  ctx.strokeStyle = '#ef4444'
  ctx.lineWidth = 1.5
  drawRoundedRectPath(ctx, cx - 6, cy - 6, cw + 12, ch + 12, 20)
  ctx.stroke()
  ctx.restore()
}

/**
 * Renders the live 2D Product Mockup Preview onto an on-screen <canvas>.
 */
export function renderProductMockupCanvas(
  canvas: HTMLCanvasElement,
  printSheet: HTMLCanvasElement,
  config: CustomDesignConfig,
): void {
  const ctx = canvas.getContext('2d')!
  const w = canvas.width
  const h = canvas.height

  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = '#f5efe6'
  ctx.fillRect(0, 0, w, h)

  if (config.editorType === 'mug') {
    if (config.mugView === 'wrap') {
      const mw = w * 0.86
      const mh = mw * (printSheet.height / printSheet.width)
      const mx = (w - mw) / 2
      const my = (h - mh) / 2
      ctx.drawImage(printSheet, mx, my, mw, mh)
      ctx.strokeStyle = '#c5a059'
      ctx.lineWidth = 2
      ctx.strokeRect(mx, my, mw, mh)
      return
    }

    const bodyW = w * 0.5
    const bodyH = h * 0.68
    const bx = (w - bodyW) / 2 - (config.mugView === 'front' ? w * 0.04 : -w * 0.04)
    const by = (h - bodyH) / 2

    // Handle on right for front view, left for back view
    ctx.save()
    ctx.strokeStyle = '#ece6dc'
    ctx.lineWidth = 24
    ctx.beginPath()
    if (config.mugView === 'front') {
      ctx.arc(bx + bodyW - 4, by + bodyH * 0.5, bodyH * 0.25, -Math.PI / 2, Math.PI / 2)
    } else {
      ctx.arc(bx + 4, by + bodyH * 0.5, bodyH * 0.25, Math.PI / 2, (Math.PI * 3) / 2)
    }
    ctx.stroke()
    ctx.restore()

    // Ceramic mug body + slice of wrap print
    ctx.save()
    drawRoundedRectPath(ctx, bx, by, bodyW, bodyH, 22)
    ctx.fillStyle = '#faf7f2'
    ctx.fill()
    ctx.clip()

    const sx = config.mugView === 'front' ? 0 : printSheet.width * 0.48
    const sw = printSheet.width * 0.52
    ctx.drawImage(printSheet, sx, 0, sw, printSheet.height, bx, by + bodyH * 0.08, bodyW, bodyH * 0.84)

    // Cylindrical specular shading
    const grad = ctx.createLinearGradient(bx, 0, bx + bodyW, 0)
    grad.addColorStop(0, 'rgba(0,0,0,0.16)')
    grad.addColorStop(0.25, 'rgba(255,255,255,0.22)')
    grad.addColorStop(0.65, 'rgba(255,255,255,0)')
    grad.addColorStop(1, 'rgba(0,0,0,0.18)')
    ctx.fillStyle = grad
    ctx.fillRect(bx, by, bodyW, bodyH)
    ctx.restore()

    ctx.strokeStyle = '#d6cfc2'
    ctx.lineWidth = 2
    drawRoundedRectPath(ctx, bx, by, bodyW, bodyH, 22)
    ctx.stroke()
    return
  }

  if (config.editorType === 'mobile-case') {
    const caseH = h * 0.86
    const caseW = caseH * (9 / 19)
    const cx = (w - caseW) / 2
    const cy = (h - caseH) / 2

    ctx.save()
    ctx.shadowColor = 'rgba(31, 29, 26, 0.2)'
    ctx.shadowBlur = 24
    ctx.fillStyle = '#1f1d1a'
    drawRoundedRectPath(ctx, cx - 8, cy - 8, caseW + 16, caseH + 16, 40)
    ctx.fill()
    ctx.restore()

    ctx.save()
    drawRoundedRectPath(ctx, cx, cy, caseW, caseH, 34)
    ctx.clip()
    ctx.drawImage(printSheet, cx, cy, caseW, caseH)
    ctx.restore()

    drawCameraCutout(ctx, config.cameraCutout, cx, cy, caseW, caseH)
    return
  }

  if (config.editorType === 'photo-frame') {
    const fw = w * 0.74
    const fh = fw * 0.75
    const fx = (w - fw) / 2
    const fy = (h - fh) / 2

    const frameColors: Record<CustomDesignConfig['frameStyle'], string> = {
      'champagne-gold': '#c5a059',
      'teak-wood': '#6e4728',
      'slate-stone': '#4a4a48',
      'crystal-glass': '#dce4e8',
    }

    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.22)'
    ctx.shadowBlur = 22
    ctx.fillStyle = frameColors[config.frameStyle]
    drawRoundedRectPath(ctx, fx - 22, fy - 22, fw + 44, fh + 44, 14)
    ctx.fill()
    ctx.restore()

    ctx.drawImage(printSheet, fx, fy, fw, fh)
    return
  }

  if (config.editorType === 'cushion') {
    const size = Math.min(w, h) * 0.78
    const cx = (w - size) / 2
    const cy = (h - size) / 2

    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.18)'
    ctx.shadowBlur = 22
    drawRoundedRectPath(ctx, cx, cy, size, size, 38)
    ctx.fillStyle = '#faf7f2'
    ctx.fill()
    ctx.clip()
    ctx.drawImage(printSheet, cx, cy, size, size)

    const seamGrad = ctx.createRadialGradient(w / 2, h / 2, size * 0.25, w / 2, h / 2, size * 0.72)
    seamGrad.addColorStop(0, 'rgba(255,255,255,0.08)')
    seamGrad.addColorStop(1, 'rgba(0,0,0,0.14)')
    ctx.fillStyle = seamGrad
    ctx.fillRect(cx, cy, size, size)
    ctx.restore()

    ctx.strokeStyle = '#d6cfc2'
    ctx.lineWidth = 3
    drawRoundedRectPath(ctx, cx, cy, size, size, 38)
    ctx.stroke()
    return
  }

  if (config.editorType === 'keychain') {
    const size = Math.min(w, h) * 0.62
    const kx = (w - size) / 2
    const ky = (h - size) / 2 + 24

    // Metallic keyring at top
    ctx.save()
    ctx.strokeStyle = '#9ca3af'
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.arc(w / 2, ky - 34, 24, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(w / 2, ky - 10)
    ctx.lineTo(w / 2, ky + 12)
    ctx.stroke()
    ctx.restore()

    ctx.save()
    applyKeychainClip(ctx, config.keychainShape, kx, ky, size, size)
    ctx.clip()
    ctx.drawImage(printSheet, kx, ky, size, size)
    ctx.restore()

    ctx.save()
    applyKeychainClip(ctx, config.keychainShape, kx, ky, size, size)
    ctx.strokeStyle = '#9b7a38'
    ctx.lineWidth = 4
    ctx.stroke()

    // Grommet hole guard
    ctx.fillStyle = '#f5efe6'
    ctx.beginPath()
    ctx.arc(w / 2, ky + size * 0.12, 8, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#9ca3af'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.restore()
    return
  }

  if (config.editorType === 'tshirt') {
    const shirtW = w * 0.72
    const shirtH = h * 0.82
    const sx = (w - shirtW) / 2
    const sy = (h - shirtH) / 2

    // Clean T-shirt silhouette
    ctx.save()
    ctx.fillStyle = '#1f1d1a'
    ctx.beginPath()
    ctx.moveTo(sx + shirtW * 0.25, sy)
    ctx.quadraticCurveTo(sx + shirtW * 0.5, sy + (config.apparelSide === 'front' ? 42 : 16), sx + shirtW * 0.75, sy)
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

    // Printable area inside chest/back
    const px = sx + shirtW * 0.3
    const py = sy + shirtH * 0.22
    const pw = shirtW * 0.4
    const ph = pw * (printSheet.height / printSheet.width)
    ctx.drawImage(printSheet, px, py, pw, ph)
    ctx.strokeStyle = 'rgba(231, 215, 180, 0.5)'
    ctx.setLineDash([4, 4])
    ctx.strokeRect(px, py, pw, ph)
    ctx.restore()
    return
  }

  if (config.editorType === 'led-lamp') {
    const plateSize = Math.min(w, h) * 0.54
    const px = (w - plateSize) / 2
    const py = h * 0.1

    // Illuminated acrylic plate
    ctx.save()
    ctx.shadowColor = 'rgba(251, 191, 36, 0.35)'
    ctx.shadowBlur = 28
    drawRoundedRectPath(ctx, px, py, plateSize, plateSize, 20)
    ctx.fillStyle = '#faf7f2'
    ctx.fill()
    ctx.clip()
    ctx.drawImage(printSheet, px, py, plateSize, plateSize)
    ctx.restore()

    // Glowing LED slot + dark lamp base
    ctx.fillStyle = '#fbbf24'
    drawRoundedRectPath(ctx, w / 2 - plateSize * 0.42, py + plateSize + 4, plateSize * 0.84, 10, 5)
    ctx.fill()

    ctx.fillStyle = '#1f1d1a'
    drawRoundedRectPath(ctx, w / 2 - plateSize * 0.56, py + plateSize + 14, plateSize * 1.12, 64, 18)
    ctx.fill()
    return
  }

  // BOTTLE cylindrical mockup
  const bw = w * 0.36
  const bh = h * 0.74
  const bx = (w - bw) / 2
  const by = (h - bh) / 2 + 16

  // Cap
  ctx.fillStyle = '#1f1d1a'
  drawRoundedRectPath(ctx, bx + bw * 0.24, by - 36, bw * 0.52, 40, 10)
  ctx.fill()

  ctx.save()
  drawRoundedRectPath(ctx, bx, by, bw, bh, 26)
  ctx.fillStyle = '#faf7f2'
  ctx.fill()
  ctx.clip()
  ctx.drawImage(printSheet, bx, by + bh * 0.16, bw, bh * 0.74)

  const cylGrad = ctx.createLinearGradient(bx, 0, bx + bw, 0)
  cylGrad.addColorStop(0, 'rgba(0,0,0,0.22)')
  cylGrad.addColorStop(0.28, 'rgba(255,255,255,0.28)')
  cylGrad.addColorStop(0.7, 'rgba(255,255,255,0)')
  cylGrad.addColorStop(1, 'rgba(0,0,0,0.24)')
  ctx.fillStyle = cylGrad
  ctx.fillRect(bx, by, bw, bh)
  ctx.restore()

  ctx.strokeStyle = '#9ca3af'
  ctx.lineWidth = 2
  drawRoundedRectPath(ctx, bx, by, bw, bh, 26)
  ctx.stroke()
}

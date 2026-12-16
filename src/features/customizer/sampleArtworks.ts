export interface SampleArtworkPreset {
  id: string
  label: string
  themeAccent: string
  bgStart: string
  bgEnd: string
  defaultTitle: string
  defaultSubtext: string
}

export const SAMPLE_ARTWORKS: readonly SampleArtworkPreset[] = [
  {
    id: 'floral-couple',
    label: 'Floral Couple',
    themeAccent: '#8e2424',
    bgStart: '#fdf9f3',
    bgEnd: '#f1e4d4',
    defaultTitle: 'Aarav & Riya',
    defaultSubtext: 'Forever Together • 14 Dec',
  },
  {
    id: 'golden-crest',
    label: 'Anniversary Gold',
    themeAccent: '#9b7a38',
    bgStart: '#222126',
    bgEnd: '#352f28',
    defaultTitle: 'Happy Anniversary',
    defaultSubtext: '25 Years of Grace',
  },
  {
    id: 'botanical-pastel',
    label: 'Botanical Sage',
    themeAccent: '#4b6553',
    bgStart: '#eef3ef',
    bgEnd: '#dce6de',
    defaultTitle: 'With Warmest Wishes',
    defaultSubtext: 'Crafted by Doodle Gift House',
  },
] as const

export function createSampleArtworkDataUrl(presetId: string): string {
  const preset = SAMPLE_ARTWORKS.find((p) => p.id === presetId) ?? SAMPLE_ARTWORKS[0]
  const canvas = document.createElement('canvas')
  canvas.width = 960
  canvas.height = 720
  const ctx = canvas.getContext('2d')!

  const grad = ctx.createLinearGradient(0, 0, 960, 720)
  grad.addColorStop(0, preset.bgStart)
  grad.addColorStop(1, preset.bgEnd)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 960, 720)

  // Soft studio bokeh circles
  ctx.save()
  ctx.globalAlpha = preset.id === 'golden-crest' ? 0.16 : 0.25
  ctx.fillStyle = preset.themeAccent
  ctx.beginPath()
  ctx.arc(170, 140, 140, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(810, 590, 175, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // Delicate double medallion border
  ctx.strokeStyle = preset.themeAccent
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.arc(480, 360, 235, 0, Math.PI * 2)
  ctx.stroke()

  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(480, 360, 218, 0, Math.PI * 2)
  ctx.stroke()

  // Botanical wreath leaves
  ctx.save()
  ctx.translate(480, 360)
  ctx.fillStyle = preset.themeAccent
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2
    ctx.save()
    ctx.rotate(angle)
    ctx.globalAlpha = 0.72
    ctx.beginPath()
    ctx.ellipse(0, -206, 9, 20, 0.35, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  ctx.restore()

  // Center illustration / monogram
  ctx.fillStyle = preset.id === 'golden-crest' ? '#f7e7c4' : '#2a2824'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '700 84px Georgia, serif'
  ctx.fillText(preset.id === 'floral-couple' ? 'A ♥ R' : preset.id === 'golden-crest' ? '25' : 'DGH', 480, 325)

  ctx.font = 'italic 30px Georgia, serif'
  ctx.fillStyle = preset.themeAccent
  ctx.fillText(preset.defaultTitle, 480, 412)

  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif'
  ctx.globalAlpha = 0.85
  ctx.fillText(preset.defaultSubtext.toUpperCase(), 480, 456)

  return canvas.toDataURL('image/png')
}

export type ViewingAngle = 'front' | 'studio' | 'side' | 'back' | 'top'

export const VIEWING_ANGLE_POSITIONS: Record<ViewingAngle, [number, number, number]> = {
  front: [0, 0.25, 4.4],
  studio: [2.45, 1.35, 3.65],
  side: [4.3, 0.3, 0.25],
  back: [0, 0.3, -4.4],
  top: [0, 4.35, 1.15],
}

export const PRODUCT_COLOR_VARIATIONS = [
  { id: 'ivory', label: 'Warm Ivory', hex: '#faf7f2' },
  { id: 'charcoal', label: 'Matte Charcoal', hex: '#1f1d1a' },
  { id: 'champagne', label: 'Champagne Gold', hex: '#c5a059' },
  { id: 'sage', label: 'Soft Sage', hex: '#7d8f79' },
  { id: 'rose', label: 'Blush Quartz', hex: '#d8a7a7' },
  { id: 'navy', label: 'Midnight Navy', hex: '#243447' },
] as const

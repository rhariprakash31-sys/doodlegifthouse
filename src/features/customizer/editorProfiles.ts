import type {
  CatalogProduct,
  CustomDesignConfig,
  DesignTheme,
  EditorType,
} from '@/types'

export interface EditorProfile {
  type: EditorType
  label: string
  printAreaLabel: string
  aspectRatio: number
  printWidth: number
  printHeight: number
}

export const EDITOR_PROFILES: Record<EditorType, EditorProfile> = {
  mug: {
    type: 'mug',
    label: 'Ceramic Mug (Wrap-Around)',
    printAreaLabel: 'Wrap Printable Region (200 x 90 mm ratio)',
    aspectRatio: 20 / 9,
    printWidth: 2400,
    printHeight: 1080,
  },
  'mobile-case': {
    type: 'mobile-case',
    label: 'Mobile Phone Case',
    printAreaLabel: 'Phone Case Back + Camera Cutout Guard',
    aspectRatio: 9 / 19,
    printWidth: 1125,
    printHeight: 2375,
  },
  'photo-frame': {
    type: 'photo-frame',
    label: 'Photo Frame & Plaque',
    printAreaLabel: 'Framed Portrait / Landscape Area',
    aspectRatio: 4 / 3,
    printWidth: 1800,
    printHeight: 1350,
  },
  cushion: {
    type: 'cushion',
    label: 'Cushion & Pillow',
    printAreaLabel: 'Front Square Printable Area',
    aspectRatio: 1,
    printWidth: 1800,
    printHeight: 1800,
  },
  keychain: {
    type: 'keychain',
    label: 'Custom Keychain',
    printAreaLabel: 'Shape-Masked Keychain Print Zone',
    aspectRatio: 1,
    printWidth: 1200,
    printHeight: 1200,
  },
  tshirt: {
    type: 'tshirt',
    label: 'Custom T-Shirt / Hoodie',
    printAreaLabel: 'Front & Back Apparel Print Zones',
    aspectRatio: 4 / 5,
    printWidth: 1600,
    printHeight: 2000,
  },
  bottle: {
    type: 'bottle',
    label: 'Cylindrical Sipper & Bottle',
    printAreaLabel: 'Cylindrical Wrap Print Area',
    aspectRatio: 16 / 9,
    printWidth: 2000,
    printHeight: 1125,
  },
  'led-lamp': {
    type: 'led-lamp',
    label: 'LED Illusion Photo Lamp',
    printAreaLabel: 'Illuminated Optical Plate Area',
    aspectRatio: 1,
    printWidth: 1500,
    printHeight: 1500,
  },
}

export const DESIGN_THEMES: {
  id: DesignTheme
  label: string
  bg: string
  border: string
  defaultText: string
}[] = [
  { id: 'ivory-atelier', label: 'Warm Ivory', bg: '#faf7f2', border: '#c5a059', defaultText: '#1f1d1a' },
  { id: 'champagne-frame', label: 'Champagne Gold', bg: '#f3e8d2', border: '#9b7a38', defaultText: '#2c2416' },
  { id: 'botanical-sage', label: 'Soft Sage', bg: '#e9efe6', border: '#556651', defaultText: '#1f1d1a' },
  { id: 'polaroid-classic', label: 'Polaroid Ivory', bg: '#ffffff', border: '#e6dfd3', defaultText: '#1f1d1a' },
  { id: 'midnight-luxe', label: 'Midnight Charcoal', bg: '#1f1d1a', border: '#c5a059', defaultText: '#faf7f2' },
]

export const STUDIO_FONTS = [
  { id: 'serif', label: 'Cormorant Serif', css: '"Cormorant Garamond", Georgia, serif' },
  { id: 'sans', label: 'Jakarta Sans', css: '"Plus Jakarta Sans", Arial, sans-serif' },
  { id: 'classic', label: 'Georgia Classic', css: 'Georgia, "Times New Roman", serif' },
  { id: 'script', label: 'Calligraphy Script', css: '"Brush Script MT", "Segoe Script", cursive' },
  { id: 'mono', label: 'Atelier Mono', css: '"Courier New", monospace' },
] as const

export const TEXT_COLOR_SWATCHES = [
  '#1f1d1a',
  '#faf7f2',
  '#9b7a38',
  '#c5a059',
  '#556651',
  '#7c2d12',
  '#1e3a8a',
] as const

export function inferEditorTypeForProduct(product?: CatalogProduct): EditorType {
  if (!product) return 'mug'
  const haystack = `${product.name} ${product.category} ${product.productType}`.toLowerCase()
  if (haystack.includes('mobile') || haystack.includes('phone') || haystack.includes('case')) return 'mobile-case'
  if (haystack.includes('keychain')) return 'keychain'
  if (haystack.includes('cushion') || haystack.includes('pillow')) return 'cushion'
  if (haystack.includes('t-shirt') || haystack.includes('tshirt') || haystack.includes('hoodie') || haystack.includes('sweatshirt')) return 'tshirt'
  if (haystack.includes('sipper') || haystack.includes('bottle') || haystack.includes('tumbler') || haystack.includes('flask')) return 'bottle'
  if (haystack.includes('led') || haystack.includes('lamp')) return 'led-lamp'
  if (haystack.includes('frame') || haystack.includes('plaque') || haystack.includes('magnet')) return 'photo-frame'
  return 'mug'
}

export function createDefaultDesignConfig(editorType: EditorType): CustomDesignConfig {
  return {
    editorType,
    designTheme: 'ivory-atelier',
    crop: { x: 0, y: 0 },
    zoom: 1,
    rotation: 0,
    croppedAreaPixels: null,
    imageScale: 1,
    offsetX: 0,
    offsetY: 0,
    primaryText: '',
    secondaryText: '',
    fontFamily: STUDIO_FONTS[0].css,
    textColor: '#1f1d1a',
    textSize: 44,
    textPosition: 'bottom',
    mugView: 'front',
    mugPlacement: 'center',
    cameraCutout: 'corner-triple',
    frameStyle: 'champagne-gold',
    keychainShape: 'rounded-rect',
    apparelSide: 'front',
    apparelPlacement: 'center-chest',
    bottlePlacement: 'wrap',
  }
}

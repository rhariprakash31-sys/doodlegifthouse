export type ProductDivision = 'finished' | 'blank'

export type StockStatus = 'in_stock' | 'out_of_stock' | 'made_to_order'

export type VerificationStatus = 'verified_supplier' | 'derived_template' | 'imported_custom'

export type ModelPreset = 'mug' | 'cushion' | 'tumbler' | 'plaque' | 'giftbox'

export type EditorType =
  | 'mug'
  | 'mobile-case'
  | 'photo-frame'
  | 'cushion'
  | 'keychain'
  | 'tshirt'
  | 'bottle'
  | 'led-lamp'

export type Model3DType = EditorType

export type MugPlacement = 'center' | 'left' | 'right' | 'full-wrap'
export type MugViewSide = 'front' | 'back' | 'wrap'
export type CameraCutoutStyle = 'corner-triple' | 'center-island' | 'wide-bar'
export type FrameStyle = 'champagne-gold' | 'teak-wood' | 'slate-stone' | 'crystal-glass'
export type KeychainShape = 'circle' | 'rounded-rect' | 'heart'
export type ApparelSide = 'front' | 'back'
export type ApparelPlacement = 'center-chest' | 'left-pocket' | 'full-front'
export type DesignTheme = 'ivory-atelier' | 'champagne-frame' | 'botanical-sage' | 'polaroid-classic' | 'midnight-luxe'

export interface CropPixels {
  x: number
  y: number
  width: number
  height: number
}

export interface CustomDesignConfig {
  editorType: EditorType
  designTheme: DesignTheme
  // Photo crop & transform
  crop: { x: number; y: number }
  zoom: number
  rotation: number
  croppedAreaPixels: CropPixels | null
  imageScale: number
  offsetX: number
  offsetY: number
  // Text & typography
  primaryText: string
  secondaryText: string
  fontFamily: string
  textColor: string
  textSize: number
  textPosition: 'top' | 'bottom' | 'center'
  // Product-specific options
  mugView: MugViewSide
  mugPlacement: MugPlacement
  cameraCutout: CameraCutoutStyle
  frameStyle: FrameStyle
  keychainShape: KeychainShape
  apparelSide: ApparelSide
  apparelPlacement: ApparelPlacement
  bottlePlacement: 'front' | 'wrap'
}

export interface SavedCustomDesign {
  designId: string
  productId: string
  productName: string
  editorType: EditorType
  originalFileName: string | null
  hasOriginalImage: boolean
  /** Lightweight preview thumbnail (data URL) safe for cart display */
  previewThumbnailUrl: string
  /** Key in private IndexedDB store holding original photo + high-res print PNG */
  privateStorageKey: string
  printDimensions: { width: number; height: number }
  config: CustomDesignConfig
  savedAt: string
}

export interface ProductVariant {
  id: string
  title: string
  sku: string | null
  priceInr: number | null
  compareAtInr: number | null
  available: boolean
  weightGrams: number | null
  options: string[]
}

export interface ProductGalleryItem {
  id: string
  label: string
  angle: string
  preset: ModelPreset
  accentHex: string
  imageUrl?: string | null
}

export interface CatalogProduct {
  id: string
  slug: string
  sku: string
  name: string
  division: ProductDivision
  category: string
  productType: string
  description: string
  material: string | null
  dimensions: string | null
  weightGrams: number | null
  capacity: string | null
  colour: string | null
  availableSizes: string[]
  variants: ProductVariant[]
  retailPriceInr: number | null
  wholesalePriceInr: number | null
  minOrderQty: number
  moqNote: string | null
  stockStatus: StockStatus
  images: ProductGalleryItem[]
  specifications: Record<string, string>
  customisationAvailable: boolean
  customisationNote: string
  productionTime: string
  deliveryInfo: string
  modelPreset: ModelPreset
  accentHex: string
  verificationStatus: VerificationStatus
  sourceHandle?: string
  tags: string[]
}

export interface CategoryDefinition {
  id: string
  name: string
  division: ProductDivision
  description: string
  preset: ModelPreset
  accentHex: string
}

export interface CategoryTile {
  id: string
  title: string
  subtitle: string
  segment: ProductDivision | 'all'
  categoryQuery: string
  placeholderLabel: string
  accentHex: string
  imageUrl?: string
}

export interface CartItem {
  product: CatalogProduct
  variantId?: string
  variantTitle?: string
  quantity: number
  customNote?: string
  customDesign?: SavedCustomDesign
}

export type Product = CatalogProduct
export type CustomerSegment = ProductDivision

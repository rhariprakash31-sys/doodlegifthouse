import { Product3DViewer } from '@/components/three/Product3DViewer'
import type { ViewingAngle } from '@/components/three/viewerConstants'
import type { Model3DType, ModelPreset } from '@/types'

function mapPresetTo3DModel(preset: ModelPreset): Model3DType {
  if (preset === 'mug') return 'mug'
  if (preset === 'tumbler') return 'bottle'
  if (preset === 'cushion') return 'cushion'
  if (preset === 'plaque') return 'photo-frame'
  return 'led-lamp'
}

interface PreviewCanvasProps {
  preset?: ModelPreset
  modelType?: Model3DType
  accentColor?: string
  label?: string
  heightClassName?: string
  allowToggle?: boolean
  externalAngle?: ViewingAngle
  externalAngleTrigger?: number
}

export function PreviewCanvas({
  preset = 'mug',
  modelType,
  accentColor = '#faf7f2',
  label = 'Interactive 3D Gift Preview',
  heightClassName = 'h-72 sm:h-96',
  externalAngle,
  externalAngleTrigger,
}: PreviewCanvasProps) {
  return (
    <Product3DViewer
      modelType={modelType ?? mapPresetTo3DModel(preset)}
      label={label}
      initialColor={accentColor}
      heightClassName={heightClassName}
      externalAngle={externalAngle}
      externalAngleTrigger={externalAngleTrigger}
    />
  )
}

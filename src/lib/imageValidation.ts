export const MAX_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024 // 10 MB

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const ALLOWED_EXT_REGEX = /\.(jpe?g|png|webp)$/i

export type ImageValidationResult =
  | {
      ok: true
      dataUrl: string
      fileName: string
      mimeType: string
      sizeBytes: number
      width: number
      height: number
    }
  | {
      ok: false
      error: string
    }

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result)
      } else {
        reject(new Error('Could not read image data.'))
      }
    }
    reader.onerror = () => reject(new Error('Failed to read selected file.'))
    reader.readAsDataURL(file)
  })
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('The selected file could not be decoded as an image.'))
    img.src = src
  })
}

export async function validateAndReadCustomerImage(file: File): Promise<ImageValidationResult> {
  if (!file) {
    return { ok: false, error: 'No file selected.' }
  }

  const hasValidMime = ALLOWED_MIME_TYPES.has(file.type.toLowerCase())
  const hasValidExt = ALLOWED_EXT_REGEX.test(file.name)

  if (!hasValidMime && !hasValidExt) {
    return {
      ok: false,
      error: `Unsupported file format ("${file.name}"). Please upload a JPG, JPEG, PNG, or WEBP image.`,
    }
  }

  if (file.size <= 0) {
    return { ok: false, error: 'The selected image file is empty.' }
  }

  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(2)
    return {
      ok: false,
      error: `Image is ${mb} MB, which exceeds the 10 MB safety limit. Please choose a smaller file.`,
    }
  }

  try {
    const dataUrl = await readFileAsDataUrl(file)
    const img = await loadImageElement(dataUrl)
    if (img.naturalWidth < 10 || img.naturalHeight < 10) {
      return {
        ok: false,
        error: 'Image resolution is too small to print cleanly.',
      }
    }
    return {
      ok: true,
      dataUrl,
      fileName: file.name,
      mimeType: file.type || 'image/png',
      sizeBytes: file.size,
      width: img.naturalWidth,
      height: img.naturalHeight,
    }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to process uploaded image.',
    }
  }
}

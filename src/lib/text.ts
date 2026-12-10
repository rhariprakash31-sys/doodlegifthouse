/**
 * Sanitises third-party supplier SEO boilerplate and truncations into clean DOODLE GIFT HOUSE copy
 * without fabricating prices, weights, dimensions, or availability.
 */
export function sanitizeCatalogDescription(raw: string): string {
  if (!raw || !raw.trim()) {
    return 'Verified product specification sourced for the DOODLE GIFT HOUSE studio catalogue.'
  }

  let text = raw
    .replace(/\bDeeher\s*Gifts\s*,?\s*Pune\s*,?\s*India\b/gi, 'DOODLE GIFT HOUSE')
    .replace(/\bat\s+Deeher\s*Gifts\b/gi, 'at DOODLE GIFT HOUSE')
    .replace(/\bfrom\s+Deeher\s*Gifts\b/gi, 'from DOODLE GIFT HOUSE')
    .replace(/\bChoose\s+Deeher\s*Gifts\b/gi, 'Choose DOODLE GIFT HOUSE')
    .replace(/\bDeeher\s*Gifts\b/gi, 'DOODLE GIFT HOUSE')
    .replace(
      /\bThe Gift Shop\s*[-–]\s*Personalized gift shop at Swargate,?\s*Pune\b/gi,
      'DOODLE GIFT HOUSE',
    )
    .replace(/\bin Pune,?\s*India\b/gi, 'across India')
    .replace(/\bat Swargate,?\s*Pune\b/gi, 'from our studio')
    .replace(/\s+/g, ' ')
    .trim()

  // Fix awkward mid-sentence truncations ending with commas or partial words
  if ((text.length > 180 || /[,;:]$/.test(text)) && !/[.!?)]$/.test(text)) {
    const lastPeriod = Math.max(text.lastIndexOf('. '), text.lastIndexOf('! '), text.lastIndexOf('? '))
    if (lastPeriod > text.length * 0.45) {
      text = text.slice(0, lastPeriod + 1).trim()
    } else {
      const cleanedTail = text.replace(/[,;:\s]+\S*$/, '').trim()
      text = cleanedTail ? `${cleanedTail}.` : text
    }
  }

  return text
}

/**
 * Formats MOQ cleanly without stripping unmatched inner parentheses.
 */
export function formatMoqLabel(minOrderQty: number, moqNote?: string | null): string {
  if (!moqNote || !moqNote.trim()) {
    return `${minOrderQty} ${minOrderQty === 1 ? 'unit' : 'units'}`
  }
  let cleanNote = moqNote.trim()
  if (cleanNote.startsWith('(') && cleanNote.endsWith(')')) {
    cleanNote = cleanNote.slice(1, -1).trim()
  }
  return `${minOrderQty} — ${cleanNote}`
}

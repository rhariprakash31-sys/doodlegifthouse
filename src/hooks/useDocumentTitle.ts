import { useEffect } from 'react'
import { env } from '@/lib/env'

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.querySelector(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

/**
 * Updates browser document title, meta description, and Open Graph tags per route.
 */
export function useDocumentTitle(pageTitle: string, description?: string): void {
  useEffect(() => {
    const fullTitle = `${pageTitle} | ${env.brandName}`
    document.title = fullTitle
    upsertMetaTag('property', 'og:title', fullTitle)
    upsertMetaTag('name', 'twitter:title', fullTitle)

    if (description) {
      upsertMetaTag('name', 'description', description)
      upsertMetaTag('property', 'og:description', description)
      upsertMetaTag('name', 'twitter:description', description)
    }
  }, [pageTitle, description])
}

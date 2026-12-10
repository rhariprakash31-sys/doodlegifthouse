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

function upsertCanonicalLink(url: string): void {
  let link = document.querySelector('link[rel="canonical"]')
  if (!link) {
    link = document.createElement('link')
    link.setAttribute('rel', 'canonical')
    document.head.appendChild(link)
  }
  link.setAttribute('href', url)
}

/**
 * Updates browser document title, canonical link, meta description, and Open Graph tags per route.
 */
export function useDocumentTitle(pageTitle: string, description?: string): void {
  useEffect(() => {
    const fullTitle = `${pageTitle} | ${env.brandName}`
    document.title = fullTitle
    upsertMetaTag('property', 'og:title', fullTitle)
    upsertMetaTag('name', 'twitter:title', fullTitle)

    const canonicalUrl = `${window.location.origin}${window.location.pathname}`
    upsertCanonicalLink(canonicalUrl)
    upsertMetaTag('property', 'og:url', canonicalUrl)

    if (description) {
      upsertMetaTag('name', 'description', description)
      upsertMetaTag('property', 'og:description', description)
      upsertMetaTag('name', 'twitter:description', description)
    }
  }, [pageTitle, description])
}

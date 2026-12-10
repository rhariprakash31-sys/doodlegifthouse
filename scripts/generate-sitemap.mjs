import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
const divB = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/divisionB.json'), 'utf8'))
const divABase = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/divisionASupplierBase.json'), 'utf8'))
const tmplText = fs.readFileSync(path.join(ROOT, 'src/data/divisionATemplates.ts'), 'utf8')
const templateSlugs = Array.from(tmplText.matchAll(/slug:\s*'([^']+)'/g)).map((m) => m[1])

const baseUrl = (process.env.SITE_URL || 'https://doodlegifthouse.pages.dev').replace(/\/+$/, '')

const staticPaths = [
  '/',
  '/shop',
  '/personalised-gifts',
  '/blank-products',
  '/customize',
  '/contact',
]

const productSlugs = Array.from(
  new Set([
    ...templateSlugs,
    ...divABase.map((x) => x.slug),
    ...divB.map((x) => x.slug),
  ]),
)

const today = '2026-12-09'
const urls = [
  ...staticPaths.map((p) => ({ loc: `${baseUrl}${p}`, priority: p === '/' ? '1.0' : '0.8' })),
  ...productSlugs.map((slug) => ({ loc: `${baseUrl}/product/${slug}`, priority: '0.6' })),
]

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls.map(
    (u) => `  <url><loc>${u.loc}</loc><lastmod>${today}</lastmod><priority>${u.priority}</priority></url>`,
  ),
  '</urlset>',
  '',
].join('\n')

fs.writeFileSync(path.join(ROOT, 'public/sitemap.xml'), xml)
console.log('Generated public/sitemap.xml with', urls.length, 'URLs.')

import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import path from 'node:path'
import { chromium } from 'playwright-core'

const ROOT = path.resolve(import.meta.dirname, '../..')
const BASE_URL = 'http://127.0.0.1:4173'

const VIEWPORTS = [
  { name: 'mobile-360', width: 360, height: 800 },
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'mobile-430', width: 430, height: 932 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'desktop-1366', width: 1366, height: 768 },
  { name: 'desktop-1920', width: 1920, height: 1080 },
]

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url)
      if (res.ok) return
    } catch {
      // Server still booting
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error(`Timed out waiting for preview server at ${url}`)
}

async function run() {
  const viteBin = path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js')
  const server = spawn(process.execPath, [viteBin, 'preview', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], {
    cwd: ROOT,
    stdio: 'pipe',
  })

  let browser
  const consoleErrors = []
  const pageErrors = []
  const failedRequests = []
  let expectIntentionalAuthError = false

  try {
    await waitForServer(BASE_URL)
    console.log('[OK] Preview server listening at', BASE_URL)

    browser = await chromium.launch({
      channel: 'chrome',
      headless: true,
    })

    const context = await browser.newContext({ viewport: { width: 1366, height: 768 } })
    const page = await context.newPage()

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text()
        if (expectIntentionalAuthError && text.includes('status of 400')) return
        consoleErrors.push(text)
      }
    })
    page.on('pageerror', (err) => {
      pageErrors.push(err.message)
    })
    page.on('response', (res) => {
      const url = res.url()
      if (res.status() >= 400 && !(expectIntentionalAuthError && url.includes('/auth/v1/token'))) {
        failedRequests.push(`${res.status()} ${url}`)
      }
    })

    // 1. Inspect every core route, SEO metadata, canonical URL, and 404 handling
    const routes = [
      '/',
      '/shop',
      '/personalised-gifts',
      '/blank-products',
      '/product/personalised-white-11oz-ceramic-mug',
      '/product/white-mug-11-oz-high-quality',
      '/customize',
      '/contact',
      '/cart',
      '/nonexistent-page-404-test',
    ]

    for (const route of routes) {
      await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle' })
      await page.locator('h1').first().waitFor({ state: 'visible', timeout: 6000 })
      await page.waitForFunction(
        (expectedPath) => {
          const href = document.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? ''
          return expectedPath === '/' ? href.endsWith('/') : href.endsWith(expectedPath)
        },
        route,
        { timeout: 6000 },
      )
      const seo = await page.evaluate(() => ({
        title: document.title,
        desc: document.querySelector('meta[name="description"]')?.getAttribute('content') ?? '',
        canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? '',
      }))
      assert.ok(seo.title.includes('DOODLE GIFT HOUSE'), `Missing title on ${route}: ${seo.title}`)
      assert.ok(seo.desc.length > 10, `Missing meta description on ${route}`)
      assert.ok(seo.canonical.startsWith(BASE_URL), `Missing canonical URL on ${route}`)
    }
    console.log(`[PASS] Verified ${routes.length} routes + SEO titles, descriptions, and canonical URLs`)

    async function checkAllLoadedImages(minExpected, label) {
      await page.evaluate(async () => {
        const imgs = Array.from(document.querySelectorAll('img'))
        for (const img of imgs) {
          img.scrollIntoView({ behavior: 'instant', block: 'center' })
        }
        window.scrollTo(0, 0)
        await Promise.all(
          imgs.map((img) => {
            if (img.complete && img.naturalWidth > 0) return Promise.resolve()
            return new Promise((resolve) => {
              img.addEventListener('load', resolve, { once: true })
              img.addEventListener('error', resolve, { once: true })
              setTimeout(resolve, 4000)
            })
          }),
        )
      })
      const stats = await page.evaluate(() => {
        const imgs = Array.from(document.querySelectorAll('img'))
        return {
          total: imgs.length,
          broken: imgs.filter((img) => !img.complete || img.naturalWidth === 0).map((img) => img.src),
        }
      })
      assert.ok(stats.total >= minExpected, `Expected >= ${minExpected} images on ${label}, got ${stats.total}`)
      assert.equal(stats.broken.length, 0, `Broken ${label} images: ${stats.broken.join(', ')}`)
      return stats.total
    }

    // 2. Test interactive SearchModal, Catalog filters, Sort, Pagination & real loaded product images
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' })
    const homeImgCount = await checkAllLoadedImages(6, 'Home')

    await page.getByLabel('Open product search').click()
    const searchInput = page.getByPlaceholder(/Search across/i)
    await searchInput.fill('mug')
    await page.waitForTimeout(200)
    assert.ok(await page.getByText(/Top Matches/i).isVisible(), 'SearchModal results missing')
    await page.getByRole('button', { name: 'Close search', exact: true }).click()

    await page.goto(`${BASE_URL}/shop`, { waitUntil: 'networkidle' })
    const shopImgCount = await checkAllLoadedImages(8, 'Shop')

    await page.getByRole('button', { name: 'Division B: Blanks & Supplies' }).click()
    await page.getByLabel('Sort products').selectOption('price-asc')
    await page.getByRole('button', { name: 'Next' }).click()
    assert.ok(await page.getByText(/Page 2 of/i).isVisible(), 'Pagination Next failed')
    await page.getByRole('button', { name: 'Reset all filters' }).click()
    console.log(`[PASS] Home (${homeImgCount} imgs) & Shop (${shopImgCount} imgs) loaded + Search, Filters, Sort & Pagination`)

    // 3. Test Wishlist add -> Drawer -> Move to Cart -> Customizer -> Cart Persistence
    await page.goto(`${BASE_URL}/product/white-mug-11-oz-high-quality`, { waitUntil: 'networkidle' })
    const pdpImgCount = await checkAllLoadedImages(3, 'PDP')
    await page.getByRole('button', { name: /Interactive 3D/i }).click()
    await page.getByRole('button', { name: /Product Photo/i }).click()
    assert.ok(pdpImgCount >= 3)
    const enquiryHref = await page.getByRole('link', { name: /Enquire on WhatsApp/i }).getAttribute('href')
    assert.ok(enquiryHref?.startsWith('https://wa.me/919003366219?text='), 'Product enquiry wa.me href invalid')

    await page.getByRole('button', { name: /Save to Wishlist/i }).click()
    await page.getByLabel('Open wishlist').click()
    assert.ok(await page.getByRole('dialog', { name: 'Saved Wishlist' }).isVisible(), 'Wishlist drawer failed to open')
    await page.getByRole('button', { name: /Move to Cart/i }).first().click()
    await page.getByRole('button', { name: 'Close wishlist', exact: true }).click()

    await page.goto(`${BASE_URL}/customize`, { waitUntil: 'networkidle' })
    await page.getByPlaceholder(/Aarav & Riya/i).fill('QA Preview Test')
    await page.getByRole('button', { name: /Add Customised Product to Cart/i }).click()
    await page.getByText(/Custom Design Added to Cart/i).waitFor({ state: 'visible', timeout: 6000 })

    await page.goto(`${BASE_URL}/cart`, { waitUntil: 'networkidle' })
    await page.reload({ waitUntil: 'networkidle' })
    await page.getByText(/Personalised 11 oz Ceramic Mug/i).waitFor({ state: 'visible', timeout: 6000 })

    // Quantity increase/decrease & validation checks (DO NOT create a real DB order!)
    await page.getByLabel(/Increase quantity for Personalised 11 oz Ceramic Mug/i).click()
    await page.getByRole('button', { name: 'Order via WhatsApp' }).click()
    await page.getByText(/Please enter your full name/i).waitFor({ state: 'visible', timeout: 4000 })
    await page.getByLabel(/Customer Name/i).fill('Test Buyer')
    await page.getByLabel(/Mobile Number/i).fill('9003366219')
    await page.getByLabel(/Email/i).fill('invalid-email')
    await page.getByRole('button', { name: 'Order via WhatsApp' }).click()
    await page.getByText(/Please provide a valid email address/i).waitFor({ state: 'visible', timeout: 4000 })
    console.log('[PASS] Wishlist drawer, Product WhatsApp link, Customizer, Cart persistence, Qty & Validation')

    // 4. Test Contact page interactive brief & confirmed business links
    await page.goto(`${BASE_URL}/contact`, { waitUntil: 'networkidle' })
    assert.ok(await page.locator('a[href="tel:+919003366219"]').first().isVisible())
    assert.ok(await page.locator('a[href="mailto:betaxeroxcbe@gmail.com"]').first().isVisible())
    assert.ok(await page.locator('a[href="https://www.instagram.com/doodlegifthouse/"]').first().isVisible())
    assert.ok(await page.locator('a[href*="google.com/maps/dir"]').first().isVisible())

    await page.getByLabel(/Your Name/i).fill('Test Enquiry')
    await page.getByLabel(/WhatsApp \/ Mobile/i).fill('9876543210')
    await page.getByLabel(/Product Details/i).fill('Enquiring about 50 personalised mugs for Diwali gifting.')
    await page.getByRole('button', { name: /Prepare Studio Enquiry/i }).click()
    assert.ok(await page.getByText(/Formatted Enquiry Ready/i).isVisible(), 'Contact enquiry brief failed')
    console.log('[PASS] Contact page business links & Studio Enquiry builder')

    // 5. Admin route gates & Brute-Force 5-attempt lockout check
    for (const adminPath of ['/admin', '/admin/login', '/admin/dashboard', '/dashboard', '/admin/orders']) {
      await page.goto(`${BASE_URL}${adminPath}`, { waitUntil: 'networkidle' })
      assert.ok(await page.getByRole('heading', { name: 'Admin Sign In' }).isVisible(), `Unprotected ${adminPath}`)
    }

    await page.goto(`${BASE_URL}/admin/login`, { waitUntil: 'networkidle' })
    expectIntentionalAuthError = true
    for (let i = 1; i <= 5; i++) {
      await page.getByLabel('Admin Email').fill('qa-unauth@example.com')
      await page.getByLabel('Password').fill('InvalidPass123!')
      await page.getByRole('button', { name: /Sign In to Admin Dashboard/i }).click()
      await page.waitForTimeout(600)
    }
    expectIntentionalAuthError = false
    await page.getByText(/Too many failed sign-in attempts/i).waitFor({ state: 'visible', timeout: 5000 })
    console.log('[PASS] All 5 admin routes protected & brute-force lockout verified')

    // 6. Responsive overflow sweep across all 6 viewports
    const sweepRoutes = ['/', '/shop', '/contact', '/cart', '/product/personalised-white-11oz-ceramic-mug', '/admin']
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      for (const r of sweepRoutes) {
        await page.goto(`${BASE_URL}${r}`, { waitUntil: 'domcontentloaded' })
        await page.waitForTimeout(180)
        const overflow = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }))
        assert.ok(
          overflow.scrollWidth <= overflow.innerWidth + 1,
          `Horizontal overflow on ${r} @ ${vp.name}: ${overflow.scrollWidth} > ${overflow.innerWidth}`,
        )
      }
    }
    console.log(`[PASS] Zero horizontal overflow across all ${VIEWPORTS.length} viewports (${sweepRoutes.length} routes each)`)

    assert.equal(consoleErrors.length, 0, `Console errors observed: ${consoleErrors.join('; ')}`)
    assert.equal(pageErrors.length, 0, `Page uncaught errors: ${pageErrors.join('; ')}`)
    assert.equal(failedRequests.length, 0, `Failed network requests: ${failedRequests.join('; ')}`)
    console.log('[PASS] 0 console errors, 0 page errors, 0 failed network requests')
  } finally {
    if (browser) await browser.close()
    server.kill('SIGTERM')
  }
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})

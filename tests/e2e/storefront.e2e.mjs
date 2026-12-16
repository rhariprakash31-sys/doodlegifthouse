import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import path from 'node:path'
import { chromium } from 'playwright-core'

const ROOT = path.resolve(import.meta.dirname, '../..')
const BASE_URL = 'http://127.0.0.1:4173'

const VIEWPORTS = [
  { name: 'mobile-360', width: 360, height: 800 },
  { name: 'mobile-375', width: 375, height: 812 },
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'mobile-430', width: 430, height: 932 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'laptop-1024', width: 1024, height: 768 },
  { name: 'desktop-1440', width: 1440, height: 900 },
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
      '/about',
      '/product/2-in-1-executive-gift-set-gs2-01',
      '/product/aaa-11-oz-white-ceramic-sublimation-mug',
      '/customize',
      '/contact',
      '/cart',
      '/account',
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

    // 2. Test interactive SearchModal, Catalog filters, Sort, Pagination, zero prices, branding updates & loaded images
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' })
    const homeImgCount = await checkAllLoadedImages(6, 'Home')
    const homeText = await page.locator('body').innerText()
    assert.ok(!/(INR\s*\d|₹\s*\d)/i.test(homeText), 'Unexpected public price leaked on Home')
    assert.ok(!homeText.includes('betaxeroxcbe@gmail.com'), 'Hidden business email leaked in UI')
    assert.ok(homeText.includes('PREMIUM GIFT MANUFACTURER') || homeText.includes('Premium Gift Manufacturer'), 'Updated brand tagline missing')
    assert.ok(homeText.includes('Pan-India'), 'Updated Pan-India metric missing')
    assert.ok(homeText.includes('Every Gift Has a Story'), 'Redesigned hero headline missing')

    const primaryNavText = await page.locator('header nav[aria-label="Primary"]').innerText()
    assert.ok(!/\bAdmin\b/i.test(primaryNavText), 'Admin link must stay separate from primary customer navigation')
    assert.equal(await page.locator('header a[href="/admin"], footer a[href="/admin"]').count(), 0, 'Public header and footer must hide admin portal link')

    const robotsRes = await fetch(`${BASE_URL}/robots.txt`)
    assert.equal(robotsRes.status, 200, 'robots.txt missing')
    const robotsText = await robotsRes.text()
    assert.ok(robotsText.includes('Disallow: /admin'), 'robots.txt must disallow /admin crawling')

    await page.getByRole('button', { name: 'Corporate Gifts' }).click()
    await page.getByText(/Executive 2-in-1, 3-in-1/i).waitFor({ state: 'visible', timeout: 3000 })

    await page.getByLabel('Open product search').click()
    const searchInput = page.getByPlaceholder(/Search across/i)
    await searchInput.fill('gift')
    await page.waitForTimeout(200)
    assert.ok(await page.getByText(/Top Matches/i).isVisible(), 'SearchModal results missing')
    await page.getByRole('button', { name: 'Close search', exact: true }).click()

    await page.goto(`${BASE_URL}/shop`, { waitUntil: 'networkidle' })
    const shopImgCount = await checkAllLoadedImages(8, 'Shop')
    const shopText = await page.locator('body').innerText()
    assert.ok(!/(INR\s*\d|₹\s*\d)/i.test(shopText), 'Unexpected public price leaked on Shop')

    await page.locator('button[aria-label^="Quick view "]').first().click()
    await page.locator('[role="dialog"][aria-label^="Quick view:"]').waitFor({ state: 'visible', timeout: 3000 })
    await page.getByRole('button', { name: 'Close quick view', exact: true }).click()

    await page.getByRole('button', { name: 'Division B: Blank Gift Items' }).click()
    await page.getByLabel('Sort products').selectOption('name-asc')
    await page.getByRole('button', { name: 'Next' }).click()
    assert.ok(await page.getByText(/Page 2 of/i).isVisible(), 'Pagination Next failed')
    await page.getByRole('button', { name: 'Reset all filters' }).click()
    console.log(`[PASS] Home (${homeImgCount} imgs) & Shop (${shopImgCount} imgs) loaded + Zero prices + Filters, Sort & Pagination`)

    // 3. Test Wishlist add -> Drawer -> Move to Cart -> Customizer -> Cart Persistence
    await page.goto(`${BASE_URL}/product/aaa-11-oz-white-ceramic-sublimation-mug`, { waitUntil: 'networkidle' })
    const pdpImgCount = await checkAllLoadedImages(1, 'PDP')
    const pdpText = await page.locator('body').innerText()
    assert.ok(!/(INR\s*\d|₹\s*\d)/i.test(pdpText), 'Unexpected public price leaked on PDP')
    assert.ok(await page.getByText('Product Photo').first().isVisible(), 'Product Photo badge missing on PDP')
    assert.ok(pdpImgCount >= 1)
    const enquiryHref = await page.getByRole('link', { name: 'Enquire on WhatsApp', exact: true }).getAttribute('href')
    assert.ok(enquiryHref?.startsWith('https://wa.me/919003366219?text='), 'Product enquiry wa.me href invalid')

    await page.getByRole('button', { name: /Save to Wishlist/i }).click()
    await page.getByLabel('Open wishlist').click()
    assert.ok(await page.getByRole('dialog', { name: 'Saved Wishlist' }).isVisible(), 'Wishlist drawer failed to open')
    await page.getByRole('button', { name: /Move to Cart/i }).first().click()
    await page.getByRole('button', { name: 'Close wishlist', exact: true }).click()

    await page.goto(`${BASE_URL}/customize`, { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: /Preview Sample Artwork/i }).click()
    await page.getByText(/Loaded studio sample/i).waitFor({ state: 'visible', timeout: 4000 })
    const primaryTextBefore = await page.getByPlaceholder(/Aarav & Riya/i).inputValue()
    await page.getByPlaceholder(/Aarav & Riya/i).fill('QA Preview Test')
    await page.getByLabel('Undo last studio change').click()
    assert.equal(await page.getByPlaceholder(/Aarav & Riya/i).inputValue(), primaryTextBefore)
    await page.getByLabel('Redo studio change').click()
    assert.equal(await page.getByPlaceholder(/Aarav & Riya/i).inputValue(), 'QA Preview Test')
    await page.getByRole('button', { name: /Add Customised Product to Cart/i }).click()
    await page.getByText(/Custom Design Added to Cart/i).waitFor({ state: 'visible', timeout: 6000 })

    await page.getByLabel('Open shopping cart').click()
    await page.getByRole('dialog', { name: 'Shopping Cart Drawer' }).waitFor({ state: 'visible', timeout: 3000 })
    await page.getByRole('button', { name: 'Close cart drawer', exact: true }).click()

    await page.goto(`${BASE_URL}/cart`, { waitUntil: 'networkidle' })
    await page.reload({ waitUntil: 'networkidle' })
    await page.getByText(/AAA 11 oz White Ceramic Sublimation Mug/i).waitFor({ state: 'visible', timeout: 6000 })

    // Quantity increase & validation checks (DO NOT create a real DB order!)
    await page.getByLabel(/Increase quantity for AAA 11 oz White Ceramic Sublimation Mug/i).click()
    await page.getByRole('button', { name: 'Order via WhatsApp' }).click()
    await page.getByText(/Please enter your full name/i).waitFor({ state: 'visible', timeout: 4000 })
    await page.getByLabel(/Customer Name/i).fill('Test Buyer')
    await page.getByLabel(/Mobile Number/i).fill('9003366219')
    await page.getByLabel(/Email/i).fill('invalid-email')
    await page.getByRole('button', { name: 'Order via WhatsApp' }).click()
    await page.getByText(/Please provide a valid email address/i).waitFor({ state: 'visible', timeout: 4000 })
    console.log('[PASS] Wishlist drawer, Product WhatsApp link, Customizer, Cart persistence, Qty & Validation')

    // 4. Test Contact page interactive brief, fake phone rejection, WhatsApp verification box & no exposed email
    await page.goto(`${BASE_URL}/contact`, { waitUntil: 'networkidle' })
    assert.ok(await page.locator('a[href="tel:+919003366219"]').first().isVisible())
    assert.equal(await page.locator('a[href="mailto:betaxeroxcbe@gmail.com"]').count(), 0, 'Email link should be removed from UI')
    assert.ok(await page.locator('a[href="https://www.instagram.com/doodlegifthouse/"]').first().isVisible())
    assert.ok(await page.locator('a[href*="google.com/maps/dir"]').first().isVisible())

    await page.getByLabel(/Your Name/i).fill('Test Enquiry')
    await page.getByLabel(/WhatsApp \/ Mobile/i).fill('9876543210')
    await page.getByLabel(/Product Details/i).fill('Enquiring about 50 personalised mugs for Diwali gifting.')
    await page.getByRole('button', { name: /Prepare Studio Enquiry/i }).click()
    await page.getByText(/dummy patterns are blocked/i).first().waitFor({ state: 'visible', timeout: 4000 })
    await page.getByLabel(/WhatsApp \/ Mobile/i).fill('9842212345')
    assert.ok(await page.getByRole('button', { name: /Verify via WhatsApp/i }).isVisible(), 'WhatsApp verification box missing')
    await page.getByRole('button', { name: /Prepare Studio Enquiry/i }).click()
    assert.ok(await page.getByText(/Formatted Enquiry Ready/i).isVisible(), 'Contact enquiry brief failed')
    console.log('[PASS] Contact page business links, dummy-phone rejection, WhatsApp verify & Studio Enquiry builder')

    // 4b. Customer Account Sign In / Create Account tabs
    await page.goto(`${BASE_URL}/account`, { waitUntil: 'networkidle' })
    assert.ok(await page.getByRole('button', { name: 'Create Account' }).isVisible())
    assert.ok(await page.getByRole('button', { name: 'Email OTP Sign-In' }).isVisible())
    console.log('[PASS] Customer Account (/account) login & registration UI verified')

    // 5. Admin route gates & Brute-Force 5-attempt lockout check
    for (const adminPath of ['/admin', '/admin/login', '/admin/dashboard', '/dashboard', '/admin/orders']) {
      await page.goto(`${BASE_URL}${adminPath}`, { waitUntil: 'networkidle' })
      assert.ok(await page.getByRole('heading', { name: 'Admin Sign In' }).isVisible(), `Unprotected ${adminPath}`)
    }

    await page.goto(`${BASE_URL}/admin/login`, { waitUntil: 'networkidle' })
    const robotsMeta = await page.locator('meta[name="robots"]').getAttribute('content')
    assert.ok(robotsMeta?.includes('noindex'), 'Admin screen must set noindex robots meta')
    assert.equal(await page.getByText(/Protected Studio Workspace|Supabase Client/i).count(), 0, 'Unauthenticated admin gate must hide internal status metadata')
    expectIntentionalAuthError = true
    for (let i = 1; i <= 5; i++) {
      await page.getByLabel('Admin Email').fill('qa-unauth@example.com')
      await page.getByLabel('Password').fill('InvalidPass123!')
      await page.getByRole('button', { name: /Sign In to Admin Dashboard/i }).click()
      await page.locator('[role="alert"]').first().waitFor({ state: 'visible', timeout: 5000 })
      await page.waitForTimeout(150)
    }
    await page.getByText(/Too many failed sign-in attempts/i).waitFor({ state: 'visible', timeout: 5000 })
    expectIntentionalAuthError = false
    console.log('[PASS] All 5 admin routes protected & brute-force lockout verified')

    // 6. Responsive overflow sweep across all 8 viewports
    const sweepRoutes = ['/', '/shop', '/about', '/contact', '/cart', '/account', '/customize', '/product/2-in-1-executive-gift-set-gs2-01', '/admin']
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

import { Suspense, lazy } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { AdminAuthProvider } from '@/features/auth/AdminAuthProvider'
import { CustomerAuthProvider } from '@/features/auth/CustomerAuthProvider'
import { CartProvider } from '@/features/cart/CartContext'
import { CatalogProvider } from '@/features/catalog/CatalogContext'
import { QuickViewProvider } from '@/features/products/QuickViewModal'
import { SiteContentProvider } from '@/features/siteContent/SiteContentProvider'
import { WishlistProvider } from '@/features/wishlist/WishlistContext'
import { MainLayout } from '@/layouts/MainLayout'
import { HomePage } from '@/pages/HomePage'

const ShopPage = lazy(() => import('@/pages/ShopPage').then((m) => ({ default: m.ShopPage })))
const ProductDetailsPage = lazy(() =>
  import('@/pages/ProductDetailsPage').then((m) => ({ default: m.ProductDetailsPage })),
)
const BlankProductsPage = lazy(() =>
  import('@/pages/BlankProductsPage').then((m) => ({ default: m.BlankProductsPage })),
)
const AboutPage = lazy(() =>
  import('@/pages/AboutPage').then((m) => ({ default: m.AboutPage })),
)
const PersonalisedGiftsPage = lazy(() =>
  import('@/pages/PersonalisedGiftsPage').then((m) => ({ default: m.PersonalisedGiftsPage })),
)
const CustomizePage = lazy(() =>
  import('@/pages/CustomizePage').then((m) => ({ default: m.CustomizePage })),
)
const ContactPage = lazy(() =>
  import('@/pages/ContactPage').then((m) => ({ default: m.ContactPage })),
)
const CartPage = lazy(() => import('@/pages/CartPage').then((m) => ({ default: m.CartPage })))
const AccountPage = lazy(() =>
  import('@/pages/AccountPage').then((m) => ({ default: m.AccountPage })),
)
const NotFoundPage = lazy(() =>
  import('@/pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
)

const AdminLayout = lazy(() =>
  import('@/features/admin/AdminLayout').then((m) => ({ default: m.AdminLayout })),
)
const AdminOverviewView = lazy(() =>
  import('@/features/admin/AdminOverviewView').then((m) => ({ default: m.AdminOverviewView })),
)
const AdminProductsView = lazy(() =>
  import('@/features/admin/AdminProductsView').then((m) => ({ default: m.AdminProductsView })),
)
const AdminCategoriesView = lazy(() =>
  import('@/features/admin/AdminCategoriesView').then((m) => ({ default: m.AdminCategoriesView })),
)
const AdminOrdersView = lazy(() =>
  import('@/features/admin/AdminOrdersView').then((m) => ({ default: m.AdminOrdersView })),
)
const AdminImportView = lazy(() =>
  import('@/features/admin/AdminImportView').then((m) => ({ default: m.AdminImportView })),
)
const AdminPagesView = lazy(() =>
  import('@/features/admin/AdminPagesView').then((m) => ({ default: m.AdminPagesView })),
)

function RouteLoader() {
  return (
    <div className="mx-auto flex max-w-7xl items-center justify-center px-4 py-24 text-xs font-semibold tracking-widest text-charcoal-soft uppercase">
      Loading Doodle Gift House...
    </div>
  )
}

export function App() {
  return (
    <AdminAuthProvider>
      <CustomerAuthProvider>
        <SiteContentProvider>
          <CatalogProvider>
            <WishlistProvider>
              <CartProvider>
                <QuickViewProvider>
                  <BrowserRouter>
                    <Suspense fallback={<RouteLoader />}>
                      <Routes>
                        <Route element={<MainLayout />}>
                          <Route index element={<HomePage />} />
                          <Route path="shop" element={<ShopPage />} />
                          <Route path="product/:slug" element={<ProductDetailsPage />} />
                          <Route path="blank-products" element={<BlankProductsPage />} />
                          <Route path="personalised-gifts" element={<PersonalisedGiftsPage />} />
                          <Route path="customize" element={<CustomizePage />} />
                          <Route path="customize/:slug" element={<CustomizePage />} />
                          <Route path="about" element={<AboutPage />} />
                          <Route path="contact" element={<ContactPage />} />
                        <Route path="cart" element={<CartPage />} />
                        <Route path="account" element={<AccountPage />} />
                        <Route path="login" element={<AccountPage />} />
                        <Route path="dashboard" element={<Navigate to="/admin" replace />} />
                        <Route path="admin/login" element={<AdminLayout />} />
                        <Route path="admin" element={<AdminLayout />}>
                          <Route index element={<AdminOverviewView />} />
                          <Route path="dashboard" element={<Navigate to="/admin" replace />} />
                          <Route path="products" element={<AdminProductsView />} />
                          <Route path="categories" element={<AdminCategoriesView />} />
                          <Route path="orders" element={<AdminOrdersView />} />
                          <Route path="pages" element={<AdminPagesView />} />
                          <Route path="import" element={<AdminImportView />} />
                        </Route>
                        <Route path="*" element={<NotFoundPage />} />
                      </Route>
                    </Routes>
                  </Suspense>
                </BrowserRouter>
                </QuickViewProvider>
              </CartProvider>
            </WishlistProvider>
          </CatalogProvider>
        </SiteContentProvider>
      </CustomerAuthProvider>
    </AdminAuthProvider>
  )
}

export default App

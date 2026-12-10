import { useMemo, useState } from 'react'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { divisionACategories, divisionBCategories } from '@/data/categories'
import { ProductCard } from '@/features/products/ProductCard'
import { getUnitPriceInr } from '@/lib/pricing'
import type { CatalogProduct, ProductDivision } from '@/types'

type PriceFilter = 'all' | 'under-200' | '200-1000' | '1000-5000' | 'above-5000' | 'quote'
type SortMode = 'featured' | 'price-asc' | 'price-desc' | 'name-asc' | 'in-stock'

interface CatalogExplorerProps {
  products: CatalogProduct[]
  lockedDivision?: ProductDivision
  initialCategory?: string
  initialQuery?: string
  initialDivision?: ProductDivision | 'all'
  onResetAll?: () => void
}

const PAGE_SIZE = 24

export function CatalogExplorer({
  products,
  lockedDivision,
  initialCategory = 'All',
  initialQuery = '',
  initialDivision = 'all',
  onResetAll,
}: CatalogExplorerProps) {
  const [division, setDivision] = useState<ProductDivision | 'all'>(lockedDivision ?? initialDivision)
  const [category, setCategory] = useState(initialCategory)
  const [productType, setProductType] = useState('All')
  const [priceFilter, setPriceFilter] = useState<PriceFilter>('all')
  const [sortBy, setSortBy] = useState<SortMode>('featured')
  const [query, setQuery] = useState(initialQuery)
  const [page, setPage] = useState(1)

  const effectiveDivision = lockedDivision ?? division

  const divisionProducts = useMemo(() => {
    if (effectiveDivision === 'all') return products
    return products.filter((item) => item.division === effectiveDivision)
  }, [products, effectiveDivision])

  const availableCategories = useMemo(() => {
    const names = new Set(divisionProducts.map((p) => p.category))
    if (effectiveDivision === 'finished') {
      return ['All', ...divisionACategories.map((c) => c.name).filter((n) => names.has(n))]
    }
    if (effectiveDivision === 'blank') {
      return ['All', ...divisionBCategories.map((c) => c.name).filter((n) => names.has(n))]
    }
    return ['All', ...Array.from(names).sort()]
  }, [divisionProducts, effectiveDivision])

  const availableTypes = useMemo(() => {
    const base =
      category === 'All' ? divisionProducts : divisionProducts.filter((p) => p.category === category)
    return ['All', ...Array.from(new Set(base.map((p) => p.productType))).sort()]
  }, [divisionProducts, category])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = divisionProducts.filter((item) => {
      if (category !== 'All' && item.category !== category) return false
      if (productType !== 'All' && item.productType !== productType) return false

      const price = getUnitPriceInr(item)
      if (priceFilter === 'quote' && price !== null) return false
      if (priceFilter === 'under-200' && (price === null || price >= 200)) return false
      if (priceFilter === '200-1000' && (price === null || price < 200 || price > 1000)) return false
      if (priceFilter === '1000-5000' && (price === null || price < 1000 || price > 5000)) return false
      if (priceFilter === 'above-5000' && (price === null || price <= 5000)) return false

      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.category.toLowerCase().includes(q) &&
        !item.productType.toLowerCase().includes(q) &&
        !item.sku.toLowerCase().includes(q) &&
        !item.description.toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })

    if (sortBy === 'name-asc') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name))
    }
    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => (getUnitPriceInr(a) ?? Infinity) - (getUnitPriceInr(b) ?? Infinity))
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => (getUnitPriceInr(b) ?? -1) - (getUnitPriceInr(a) ?? -1))
    }
    if (sortBy === 'in-stock') {
      return [...list].sort((a, b) => (a.stockStatus === b.stockStatus ? 0 : a.stockStatus === 'in_stock' ? -1 : 1))
    }
    return list
  }, [divisionProducts, category, productType, priceFilter, query, sortBy])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const visibleItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const resetFilters = () => {
    if (!lockedDivision) setDivision('all')
    setCategory('All')
    setProductType('All')
    setPriceFilter('all')
    setSortBy('featured')
    setQuery('')
    setPage(1)
    onResetAll?.()
  }

  return (
    <div className="space-y-6">
      <div className="space-y-4 rounded-3xl border border-linen bg-white p-5 shadow-2xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {!lockedDivision ? (
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'all', label: 'All Divisions' },
                  { id: 'finished', label: 'Division A: Finished Gifts' },
                  { id: 'blank', label: 'Division B: Blanks & Supplies' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setDivision(tab.id)
                    setCategory('All')
                    setProductType('All')
                    setPage(1)
                  }}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                    division === tab.id
                      ? 'bg-charcoal text-champagne-light'
                      : 'border border-linen bg-ivory text-charcoal-soft hover:border-champagne'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-charcoal-soft uppercase">
              <SlidersHorizontal className="h-4 w-4 text-champagne-dark" />
              <span>
                {filtered.length} product{filtered.length === 1 ? '' : 's'} shown
              </span>
            </div>
          )}

          <div className="relative w-full lg:w-80">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-charcoal-soft" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(1)
              }}
              placeholder="Search name, SKU, material, or type..."
              className="w-full rounded-full border border-linen bg-ivory py-2.5 pr-8 pl-10 text-xs text-charcoal focus:border-champagne focus:outline-none"
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setQuery('')
                  setPage(1)
                }}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-charcoal-soft hover:text-charcoal"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        <div className="grid gap-3 border-t border-linen pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value)
              setProductType('All')
              setPage(1)
            }}
            className="rounded-full border border-linen bg-ivory px-4 py-2 text-xs font-medium text-charcoal focus:border-champagne focus:outline-none"
          >
            {availableCategories.map((cat) => (
              <option key={cat} value={cat}>
                Category: {cat}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by product type"
            value={productType}
            onChange={(e) => {
              setProductType(e.target.value)
              setPage(1)
            }}
            className="rounded-full border border-linen bg-ivory px-4 py-2 text-xs font-medium text-charcoal focus:border-champagne focus:outline-none"
          >
            {availableTypes.map((t) => (
              <option key={t} value={t}>
                Type: {t}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by price range"
            value={priceFilter}
            onChange={(e) => {
              setPriceFilter(e.target.value as PriceFilter)
              setPage(1)
            }}
            className="rounded-full border border-linen bg-ivory px-4 py-2 text-xs font-medium text-charcoal focus:border-champagne focus:outline-none"
          >
            <option value="all">Price: All</option>
            <option value="under-200">Under INR 200</option>
            <option value="200-1000">INR 200 – 1,000</option>
            <option value="1000-5000">INR 1,000 – 5,000</option>
            <option value="above-5000">Above INR 5,000</option>
            <option value="quote">Custom Quote / Unpriced</option>
          </select>

          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortMode)}
            className="rounded-full border border-linen bg-ivory px-4 py-2 text-xs font-medium text-charcoal focus:border-champagne focus:outline-none"
          >
            <option value="featured">Sort: Default Order</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="name-asc">Name: A to Z</option>
            <option value="in-stock">Availability: In Stock First</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-charcoal-soft">
          <span>
            Showing {visibleItems.length} of {filtered.length} matching item{filtered.length === 1 ? '' : 's'}
          </span>
          {(category !== 'All' || productType !== 'All' || priceFilter !== 'all' || query || (!lockedDivision && division !== 'all')) ? (
            <button
              type="button"
              onClick={resetFilters}
              className="font-semibold text-champagne-dark underline-offset-4 hover:underline"
            >
              Reset all filters
            </button>
          ) : null}
        </div>
      </div>

      {visibleItems.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-linen bg-white/75 p-12 text-center">
          <p className="font-display text-2xl font-semibold text-charcoal">No products match your filters</p>
          <p className="mt-2 text-sm text-charcoal-soft">
            Clear your search or category filter to view all verified products.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 rounded-full bg-charcoal px-6 py-2.5 text-xs font-semibold tracking-widest text-ivory uppercase"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleItems.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {totalPages > 1 ? (
            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => {
                  setPage((p) => Math.max(1, p - 1))
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
                className="rounded-full border border-linen bg-white px-5 py-2 text-xs font-semibold text-charcoal transition hover:border-champagne disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-xs font-semibold text-charcoal-soft">
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => {
                  setPage((p) => Math.min(totalPages, p + 1))
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
                className="rounded-full border border-linen bg-white px-5 py-2 text-xs font-semibold text-charcoal transition hover:border-champagne disabled:opacity-40"
              >
                Next
              </button>
            </div>
          ) : null}
        </>
      )}
    </div>
  )
}

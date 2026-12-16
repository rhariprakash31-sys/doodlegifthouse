import { useMemo, useState } from 'react'
import { PackageSearch, Search, SlidersHorizontal, X } from 'lucide-react'
import { LogoSectionDivider } from '@/components/ui/BrandMotifs'
import { divisionACategories, divisionBCategories } from '@/data/categories'
import { ProductCard } from '@/features/products/ProductCard'
import type { CatalogProduct, ProductDivision } from '@/types'

type SortMode = 'featured' | 'name-asc' | 'in-stock'

interface CatalogExplorerProps {
  products: CatalogProduct[]
  lockedDivision?: ProductDivision
  initialCategory?: string
  initialQuery?: string
  initialDivision?: ProductDivision | 'all'
  isLoading?: boolean
  onResetAll?: () => void
}

function ProductCardSkeleton() {
  return (
    <div className="animate-pulse rounded-3xl border border-linen bg-white p-4">
      <div className="aspect-[5/4] w-full rounded-2xl bg-ivory-deep" />
      <div className="mt-4 space-y-2 px-1">
        <div className="flex justify-between">
          <div className="h-3 w-20 rounded-full bg-ivory-deep" />
          <div className="h-3 w-24 rounded-full bg-ivory-deep" />
        </div>
        <div className="h-5 w-4/5 rounded-lg bg-ivory-deep" />
        <div className="h-3.5 w-full rounded-lg bg-ivory-deep" />
        <div className="h-3.5 w-2/3 rounded-lg bg-ivory-deep" />
      </div>
      <div className="mt-5 flex gap-2 border-t border-linen pt-3.5">
        <div className="h-8 flex-1 rounded-full bg-ivory-deep" />
        <div className="h-8 w-8 rounded-full bg-ivory-deep" />
        <div className="h-8 w-16 rounded-full bg-ivory-deep" />
      </div>
    </div>
  )
}

const PAGE_SIZE = 24

export function CatalogExplorer({
  products,
  lockedDivision,
  initialCategory = 'All',
  initialQuery = '',
  initialDivision = 'all',
  isLoading = false,
  onResetAll,
}: CatalogExplorerProps) {
  const [division, setDivision] = useState<ProductDivision | 'all'>(lockedDivision ?? initialDivision)
  const [category, setCategory] = useState(initialCategory)
  const [productType, setProductType] = useState('All')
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

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const item of divisionProducts) {
      counts.set(item.category, (counts.get(item.category) ?? 0) + 1)
    }
    return counts
  }, [divisionProducts])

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
    if (sortBy === 'in-stock') {
      return [...list].sort((a, b) => (a.stockStatus === b.stockStatus ? 0 : a.stockStatus === 'in_stock' ? -1 : 1))
    }
    return list
  }, [divisionProducts, category, productType, query, sortBy])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const visibleItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const resetFilters = () => {
    if (!lockedDivision) setDivision('all')
    setCategory('All')
    setProductType('All')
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
                  { id: 'all', label: 'All Gift Items' },
                  { id: 'finished', label: 'Division A: Personalised Gifts' },
                  { id: 'blank', label: 'Division B: Blank Gift Items' },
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
                {filtered.length} gift item{filtered.length === 1 ? '' : 's'} shown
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

        {!lockedDivision && effectiveDivision === 'all' ? (
          <div className="space-y-3 border-t border-linen pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold tracking-wider text-charcoal-soft uppercase">
              <span>Shop by Gift Category</span>
              <button
                type="button"
                onClick={() => {
                  setDivision('all')
                  setCategory('All')
                  setProductType('All')
                  setPage(1)
                }}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  category === 'All'
                    ? 'bg-champagne text-white'
                    : 'border border-linen bg-ivory text-charcoal hover:border-champagne'
                }`}
              >
                All Categories ({products.length})
              </button>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-champagne-dark">
                Personalised Gifts ({products.filter((p) => p.division === 'finished').length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {divisionACategories
                  .filter((c) => products.some((p) => p.division === 'finished' && p.category === c.name))
                  .map((c) => {
                    const cnt = products.filter((p) => p.division === 'finished' && p.category === c.name).length
                    const active = category === c.name
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setDivision('finished')
                          setCategory(c.name)
                          setProductType('All')
                          setPage(1)
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                          active
                            ? 'bg-champagne text-white shadow-2xs'
                            : 'border border-linen bg-ivory text-charcoal-soft hover:border-champagne/60 hover:text-charcoal'
                        }`}
                      >
                        <span>{c.name}</span>
                        <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-semibold text-charcoal-soft">
                          {cnt}
                        </span>
                      </button>
                    )
                  })}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-sage-dark">
                Blank Gift Items ({products.filter((p) => p.division === 'blank').length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {divisionBCategories
                  .filter((c) => products.some((p) => p.division === 'blank' && p.category === c.name))
                  .map((c) => {
                    const cnt = products.filter((p) => p.division === 'blank' && p.category === c.name).length
                    const active = category === c.name
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setDivision('blank')
                          setCategory(c.name)
                          setProductType('All')
                          setPage(1)
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                          active
                            ? 'bg-sage-dark text-white shadow-2xs'
                            : 'border border-sage/30 bg-sage-soft/60 text-sage-dark hover:border-sage'
                        }`}
                      >
                        <span>{c.name}</span>
                        <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-semibold text-sage-dark">
                          {cnt}
                        </span>
                      </button>
                    )
                  })}
              </div>
            </div>
          </div>
        ) : (
          <div className="border-t border-linen pt-4">
            <div className="mb-2 flex items-center justify-between text-[11px] font-semibold tracking-wider text-charcoal-soft uppercase">
              <span>Browse by Category</span>
              <span>{divisionProducts.length} items</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {availableCategories.map((cat) => {
                const count = cat === 'All' ? divisionProducts.length : (categoryCounts.get(cat) ?? 0)
                const active = category === cat
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCategory(cat)
                      setProductType('All')
                      setPage(1)
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'bg-champagne text-white shadow-2xs'
                        : 'border border-linen bg-ivory text-charcoal-soft hover:border-champagne/60 hover:text-charcoal'
                    }`}
                  >
                    <span>{cat}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                        active ? 'bg-white/20 text-white' : 'bg-white text-charcoal-soft'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {category !== 'All' && availableTypes.length > 2 ? (
          <div className="space-y-1.5 border-t border-linen pt-3">
            <p className="text-[11px] font-semibold tracking-wider text-charcoal-soft uppercase">
              Refine Type in {category}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {availableTypes.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setProductType(t)
                    setPage(1)
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    productType === t
                      ? 'bg-charcoal text-champagne-light'
                      : 'border border-linen bg-white text-charcoal-soft hover:border-champagne'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        ) : null}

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
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortMode)}
            className="rounded-full border border-linen bg-ivory px-4 py-2 text-xs font-medium text-charcoal focus:border-champagne focus:outline-none"
          >
            <option value="featured">Sort: Default Order</option>
            <option value="name-asc">Name: A to Z</option>
            <option value="in-stock">Availability: In Stock First</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-charcoal-soft">
          <span>
            Showing {visibleItems.length} of {filtered.length} matching item{filtered.length === 1 ? '' : 's'}
          </span>
          {(category !== 'All' || productType !== 'All' || query || (!lockedDivision && division !== 'all')) ? (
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

      {isLoading && products.length === 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <ProductCardSkeleton key={idx} />
          ))}
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="shadow-card-luxury rounded-3xl border border-dashed border-linen bg-white p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-champagne-light/60 text-champagne">
            <PackageSearch className="h-6 w-6" />
          </div>
          <p className="font-display mt-4 text-2xl font-bold text-charcoal">No products match your filters</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-charcoal-soft">
            Clear your search or category selection to explore all verified gift creations and wholesale blanks.
          </p>
          <LogoSectionDivider className="my-5" />
          <button
            type="button"
            onClick={resetFilters}
            className="rounded-full bg-champagne px-6 py-2.5 text-xs font-semibold tracking-widest text-white uppercase transition hover:bg-champagne-dark"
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

import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
const divB = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/divisionB.json'), 'utf8'))
const divABase = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/divisionASupplierBase.json'), 'utf8'))

const outLines = []
const esc = (v) => {
  if (v === null || v === undefined) return 'null'
  return "'" + String(v).replace(/'/g, "''") + "'"
}
const escArr = (arr) => {
  if (!Array.isArray(arr) || arr.length === 0) return "'{}'::text[]"
  return 'array[' + arr.map((x) => esc(x)).join(',') + ']::text[]'
}

outLines.push('-- Doodle Gift House — Verified Catalogue Seed')
outLines.push('-- Generated from src/data/divisionB.json & src/data/divisionASupplierBase.json')
outLines.push('begin;')
outLines.push('')

// 1. Seed all 38 categories (16 Division A + 22 Division B)
const categories = [
  ['div-a-mugs', 'Personalised mugs', 'finished', 'Custom wrap-printed 11 oz ceramic, magic, and patch mugs.', 'mug', '#c5a059', 1],
  ['div-a-sippers', 'Custom sippers and bottles', 'finished', 'Personalised aluminium sippers, steel bottles, and insulated tumblers.', 'tumbler', '#7d8f79', 2],
  ['div-a-keychains', 'Personalised keychains', 'finished', 'Custom printed or laser-engraved metal, wooden, and leather keychains.', 'plaque', '#b8944f', 3],
  ['div-a-metal-frames', 'Metal photo frames', 'finished', 'Custom sublimation metallic photo plaques and sleek wall/desk frames.', 'plaque', '#9b7a38', 4],
  ['div-a-glass-frames', 'Glass photo frames', 'finished', 'Crystal-clear bevelled glass photo frames printed with cherished memories.', 'plaque', '#c5a059', 5],
  ['div-a-stone-frames', 'Stone photo frames', 'finished', 'Natural chiselled slate stone photo frames with stand.', 'plaque', '#7d8f79', 6],
  ['div-a-cushions', 'Custom cushions and pillows', 'finished', 'Double-sided printed cushions and plush fur heart/square pillows.', 'cushion', '#8a9a86', 7],
  ['div-a-led-lamps', 'LED photo lamps', 'finished', '3D illusion acrylic lamps and illuminated photo keepsakes.', 'plaque', '#c5a059', 8],
  ['div-a-magnets', 'Fridge magnets', 'finished', 'Custom Polaroid-style, square, and round magnetic keepsakes.', 'plaque', '#b8944f', 9],
  ['div-a-tshirts', 'Custom T-shirts', 'finished', 'Bio-washed cotton, oversized French Terry, and dry-fit custom tees.', 'giftbox', '#7d8f79', 10],
  ['div-a-hoodies', 'Hoodies and sweatshirts', 'finished', '300–320 GSM custom printed or DTF-finished hoodies and sweatshirts.', 'giftbox', '#57524a', 11],
  ['div-a-caps', 'Personalised caps', 'finished', 'Custom printed or patch-embellished adult and kids caps.', 'giftbox', '#c5a059', 12],
  ['div-a-corporate', 'Corporate gift sets', 'finished', '2-in-1, 3-in-1, and 4-in-1 branded executive & leather combo boxes.', 'giftbox', '#c5a059', 13],
  ['div-a-diaries', 'Diaries and notebooks', 'finished', 'Customised A5 diaries and corporate notebooks with embossed/UV branding.', 'plaque', '#9b7a38', 14],
  ['div-a-organisers', 'Leather-style organisers', 'finished', 'Personalised travel folders, passport covers, card holders, and pouches.', 'giftbox', '#7d8f79', 15],
  ['div-a-gift-boxes', 'Custom gift boxes', 'finished', 'Tailored presentation boxes for mugs, pens, hampers, and festive gifting.', 'giftbox', '#c5a059', 16],
  ['div-b-mugs', 'Blank mugs', 'blank', 'AAA white, magic, patch, and tea sublimation mug blanks.', 'mug', '#c5a059', 17],
  ['div-b-sippers', 'Blank sippers', 'blank', '600 ml and 750 ml sublimation sippers, cola bottles, and travel tumblers.', 'tumbler', '#7d8f79', 18],
  ['div-b-bottles', 'Blank bottles', 'blank', 'Stainless steel & vacuum flasks for laser engraving and UV printing.', 'tumbler', '#556651', 19],
  ['div-b-keychains', 'Blank metal keychains', 'blank', 'Sublimation, stainless steel, and marking metal keychain blanks.', 'plaque', '#b8944f', 20],
  ['div-b-frames', 'Blank photo frames', 'blank', 'Sublimation glass, chiselled stone, MDF frames, and wooden plaques.', 'plaque', '#c5a059', 21],
  ['div-b-cushions', 'Blank cushions', 'blank', 'Printable cushion covers and heart/square fur pillow blanks.', 'cushion', '#8a9a86', 22],
  ['div-b-led', 'Blank LED gift products', 'blank', '3D illusion lamp bases, LED speakers, and illuminated gift blanks.', 'plaque', '#c5a059', 23],
  ['div-b-magnets', 'Blank fridge magnets', 'blank', 'Polaroid acrylic frames and 50mm/58mm magnet raw materials.', 'plaque', '#7d8f79', 24],
  ['div-b-tshirts', 'Blank T-shirts', 'blank', '180 GSM bio-washed cotton, oversized French Terry, dry-fit & polyester tees.', 'giftbox', '#57524a', 25],
  ['div-b-hoodies', 'Blank hoodies', 'blank', '300 GSM hoodies and 320 GSM sweatshirts ready for DTF/HTV.', 'giftbox', '#57524a', 26],
  ['div-b-caps', 'Caps and patches', 'blank', 'Flexi caps, polyester canvas caps, and stick-on / iron-on patches.', 'giftbox', '#c5a059', 27],
  ['div-b-sub-mat', 'Sublimation printing materials', 'blank', 'Sublimation transfer papers, protective gloves, totes, and consumables.', 'plaque', '#9b7a38', 28],
  ['div-b-dtf', 'DTF materials', 'blank', 'Double-side frosted DTF PET film rolls and cleaning solutions.', 'plaque', '#7d8f79', 29],
  ['div-b-htv', 'Heat transfer vinyl', 'blank', 'Cut-ready heat transfer vinyl rolls in studio colours.', 'plaque', '#c5a059', 30],
  ['div-b-acrylic', 'Acrylic and protective sheets', 'blank', 'Clear, silver, and copper acrylic sheets plus cold lamination rolls.', 'plaque', '#b8944f', 31],
  ['div-b-engraving', 'Engraving and marking supplies', 'blank', 'Wooden blanks, metal pens, pen sets, stands, and marking substrates.', 'plaque', '#556651', 32],
  ['div-b-heat-press', 'Heat presses', 'blank', 'Mini, 6x6 label, 15x15, 16x24, and 5-in-1 combo heat press machines.', 'giftbox', '#c5a059', 33],
  ['div-b-mug-press', 'Mug presses', 'blank', 'Single and dual-station mug heat press machines.', 'mug', '#c5a059', 34],
  ['div-b-cap-press', 'Cap presses', 'blank', 'Heavy-duty automatic cap transfer press machines.', 'giftbox', '#9b7a38', 35],
  ['div-b-sipper-press', 'Sipper presses', 'blank', 'Heavy-duty cylindrical sipper and tumbler heat press machines.', 'tumbler', '#7d8f79', 36],
  ['div-b-printers', 'Printers and machine accessories', 'blank', 'Epson sublimation/photo printers, Skycut plotters, coils, Teflon & badge machines.', 'giftbox', '#57524a', 37],
  ['div-b-packaging', 'Packaging materials', 'blank', 'Mug empty boxes, pen boxes, acrylic & metal presentation packaging.', 'giftbox', '#c5a059', 38],
]

for (const [slug, name, division, desc, preset, accent, sortOrder] of categories) {
  outLines.push(
    `insert into public.categories (slug, name, division, description, model_preset, accent_hex, sort_order) values (${esc(slug)}, ${esc(name)}, ${esc(division)}, ${esc(desc)}, ${esc(preset)}, ${esc(accent)}, ${sortOrder}) on conflict (slug) do update set name = excluded.name, description = excluded.description;`
  )
}
outLines.push('')

// 2. Seed shared 3D model records
const modelTypes = ['mug', 'bottle', 'mobile-case', 'photo-frame', 'cushion', 'keychain', 'tshirt', 'led-lamp']
for (const m of modelTypes) {
  outLines.push(
    `insert into public.product_models (model_type, storage_bucket, storage_path, model_url) values (${esc(m)}, 'product-models', ${esc(m + '.glb')}, ${esc('/models/' + m + '.glb')});`
  )
}
outLines.push('')

// 3. Seed verified supplier products (Division B + Division A base items)
const seenSlugs = new Set()
const seenSkus = new Set()
function emitProduct(raw, division) {
  let slug = raw.slug
  let sku = raw.sku
  if (seenSlugs.has(slug)) slug = `${slug}-${raw.id}`
  if (seenSkus.has(sku)) sku = `${sku}-${raw.id}`
  seenSlugs.add(slug)
  seenSkus.add(sku)

  const retail = division === 'blank' ? (raw.retailPriceInr ?? 'null') : 'null'
  const wholesale = raw.wholesalePriceInr ?? 'null'
  const weight = raw.weightGrams ?? 'null'
  const customAvail = division === 'finished' ? 'true' : 'false'

  outLines.push(
    `insert into public.products (slug, sku, name, division, category_id, category_name, product_type, description, material, dimensions, weight_grams, capacity, colour, available_sizes, retail_price_inr, wholesale_price_inr, min_order_qty, moq_note, stock_status, is_available, customisation_available, model_preset, accent_hex, verification_status, source_handle, tags) ` +
    `values (${esc(slug)}, ${esc(sku)}, ${esc(raw.name)}, ${esc(division)}, (select id from public.categories where name = ${esc(raw.category)} limit 1), ${esc(raw.category)}, ${esc(raw.productType)}, ${esc(raw.description)}, ${esc(raw.material)}, ${esc(raw.dimensions)}, ${weight}, ${esc(raw.capacity)}, ${esc(raw.colour)}, ${escArr(raw.availableSizes)}, ${retail}, ${wholesale}, ${raw.minOrderQty || 1}, ${esc(raw.moqNote)}, ${esc(raw.stockStatus)}, true, ${customAvail}, ${esc(raw.preset || 'giftbox')}, ${esc(raw.accentHex || '#c5a059')}, 'verified_supplier', ${esc(raw.slug)}, ${escArr(raw.tags)}) ` +
    `on conflict (slug) do update set name = excluded.name, wholesale_price_inr = excluded.wholesale_price_inr, stock_status = excluded.stock_status;`
  )

  if (Array.isArray(raw.variants) && raw.variants.length > 0) {
    raw.variants.forEach((v, idx) => {
      outLines.push(
        `insert into public.product_variants (product_id, external_variant_id, title, sku, price_inr, compare_at_inr, available, weight_grams, options, sort_order) ` +
        `select id, ${esc(v.id)}, ${esc(v.title)}, ${esc(v.sku)}, ${v.priceInr ?? 'null'}, ${v.compareAtInr ?? 'null'}, ${v.available ? 'true' : 'false'}, ${v.weightGrams ?? 'null'}, ${escArr(v.options)}, ${idx} from public.products where slug = ${esc(slug)} on conflict do nothing;`
      )
    })
  }
}

for (const item of divB) emitProduct(item, 'blank')
for (const item of divABase) emitProduct(item, 'finished')

outLines.push('commit;')
fs.writeFileSync(path.join(ROOT, 'supabase/seed.sql'), outLines.join('\n'))
console.log('Generated supabase/seed.sql with', divB.length + divABase.length, 'products and', categories.length, 'categories.')

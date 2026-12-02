export interface ShopDropdownCard {
  id: string
  title: string
  badge: string
  badgeBg: string
  badgeText: string
  description: string
  route: string
  iconType: 'cad' | 'printer' | 'filament'
}

export interface ShopDropdownShortcut {
  label: string
  route: string
}

export interface ShopDropdownConfig {
  bannerTitle: string
  allStoreLinkText: string
  allStoreRoute: string
  cards: ShopDropdownCard[]
  shortcuts: ShopDropdownShortcut[]
}

export interface CadMegaProduct {
  name: string
  slug: string
  spec: string
  image: string
  badge?: string
}

export interface CadMegaCategory {
  id: 'ares' | 'sketchup' | 'chaos'
  label: string
  logo: string
  secondaryLogo?: string
  description: string
  products: CadMegaProduct[]
}

export interface CadMegaMenuConfig {
  consultationText: string
  consultationBtnText: string
  categories: CadMegaCategory[]
}

export interface HardwareMegaProduct {
  name: string
  slug: string
  spec: string
  image?: string
  badge?: string
}

export interface HardwareMegaCategory {
  id: 'fdm' | 'dlp' | 'lcd' | 'scanners' | 'filaments'
  label: string
  route: string
  description: string
  products: HardwareMegaProduct[]
}

export interface HardwareMegaMenuConfig {
  consultationText: string
  consultationBtnText: string
  categories: HardwareMegaCategory[]
}

export interface ShopPageConfig {
  pageTitle: string
  pageSubtitle: string
  announcementBadge: string
  announcementText: string
}

export interface MasterNavigationConfig {
  shopDropdown: ShopDropdownConfig
  cadMegaMenu: CadMegaMenuConfig
  hardwareMegaMenu: HardwareMegaMenuConfig
  shopPage: ShopPageConfig
}

export const DEFAULT_NAVIGATION_CONFIG: MasterNavigationConfig = {
  shopDropdown: {
    bannerTitle: 'Leniva Online Store',
    allStoreLinkText: 'Explore All Store Products',
    allStoreRoute: '/shop',
    cards: [
      {
        id: 'cad_softwares',
        title: 'CAD Softwares',
        badge: 'Authorized Partner',
        badgeBg: 'bg-blue-100',
        badgeText: 'text-blue-700',
        description: 'Official perpetual & subscription licenses for ARES CAD, Trimble SketchUp, Chaos V-Ray & Enscape',
        route: '/shop?category=cad-software',
        iconType: 'cad',
      },
      {
        id: 'hardware_printers',
        title: '3D Printers & 3D Scanners',
        badge: 'Hardware Systems',
        badgeBg: 'bg-slate-100',
        badgeText: 'text-slate-700',
        description: 'Make3D Pratham FDM printers, EKA DLP/LCD resin systems & precision digitizers',
        route: '/shop/products',
        iconType: 'printer',
      },
      {
        id: 'filaments_supplies',
        title: '3D Printer Filaments',
        badge: '8 Vibrant Colours',
        badgeBg: 'bg-red-600',
        badgeText: 'text-white',
        description: 'Genuine Make3D PLA & PLA+ spools (1 KG / 1.75 mm) in stock with quick dispatch',
        route: '/shop/filaments',
        iconType: 'filament',
      },
    ],
    shortcuts: [
      { label: 'CAD Software', route: '/shop?category=cad-software' },
      { label: 'FDM Printers', route: '/shop/fdm' },
      { label: 'DLP / LCD', route: '/shop/dlp' },
      { label: '3D Scanners', route: '/shop/scanners' },
    ],
  },
  cadMegaMenu: {
    consultationText: 'Need official licensing, network deployment or CAD trial advice?',
    consultationBtnText: 'Request Software Quote →',
    categories: [
      {
        id: 'ares',
        label: 'ARES – Graebert',
        logo: '/images/brands/ares-cad.png',
        secondaryLogo: '/images/brands/grabert.png',
        description: 'Professional DWG CAD, Trinity cloud/mobile collaboration & specialized engineering toolsets.',
        products: [
          { name: 'ARES Standard', slug: 'ares-standard', spec: 'Affordable 2D/3D CAD', image: '/images/software/ares-standard.jpg' },
          { name: 'ARES Commander', slug: 'ares-commander', spec: 'Professional DWG-Native CAD', image: '/images/software/ares-commander.jpg' },
          { name: 'ARES Kudo', slug: 'ares-kudo', spec: 'Online DWG CAD & Cloud', image: '/images/software/ares-kudo.jpg' },
          { name: 'ARES Touch', slug: 'ares-touch', spec: 'Mobile DWG CAD & Field', image: '/images/software/ares-touch.jpg' },
          { name: 'ARES Mechanical', slug: 'ares-mechanical', spec: 'Mechanical Design CAD', image: '/images/software/ares-mechanical.jpg' },
          { name: 'ARES Electrical', slug: 'ares-electrical', spec: 'Electrical Schematics CAD', image: '/images/software/ares-electrical.jpg' },
          { name: 'ARES Trinity (Kudo + Touch)', slug: 'ares-trinity', spec: 'Cloud & Mobile Ecosystem', image: '/images/software/ares-commander.jpg' },
        ],
      },
      {
        id: 'sketchup',
        label: 'SketchUp – Trimble',
        logo: '/images/brands/sketchup.png',
        description: 'Industry-standard 3D modeling, reality capture point clouds, BIM integration & LayOut documentation.',
        products: [
          { name: 'SketchUp Pro', slug: 'sketchup', spec: 'Professional 3D Modeling', image: '/images/software/sketchup-pro.jpg' },
          { name: 'SketchUp Pro Scan', slug: 'sketchup-scan', spec: 'Scan-to-BIM Workflows', image: '/images/software/sketchup-scan.jpg' },
          { name: 'SketchUp Pro Advanced Workflows', slug: 'sketchup-advanced', spec: 'BIM & Advanced Integration', image: '/images/software/sketchup-advanced.jpg' },
          { name: 'SketchUp Studio', slug: 'sketchup-studio', spec: 'Full Professional Suite', image: '/images/software/sketchup-studio.jpg' },
        ],
      },
      {
        id: 'chaos',
        label: 'Chaos',
        logo: '/images/brands/chaos.jpg',
        description: 'World-leading real-time rendering, photorealistic ray tracing & architectural visualization engines.',
        products: [
          { name: 'Enscape', slug: 'enscape', spec: 'Real-Time Rendering & VR', image: '/images/software/enscape-3d.jpg' },
          { name: 'V-Ray', slug: 'vray', spec: 'Photorealistic Rendering Engine', image: '/images/software/chaos-vray.jpg' },
          { name: 'Corona', slug: 'corona', spec: 'ArchViz CPU Rendering', image: '/images/software/chaos-corona.jpg' },
        ],
      },
    ],
  },
  hardwareMegaMenu: {
    consultationText: 'Need tailored machine specifications or 3D printing configuration advice?',
    consultationBtnText: 'Request a Quote →',
    categories: [
      {
        id: 'fdm',
        label: 'FDM 3D Printers',
        route: '/products/fdm-3d-printers',
        description: 'Industrial and desktop FDM systems with build volumes up to 1 meter.',
        products: [
          { name: 'Pratham Mini', slug: 'pratham-mini', spec: '170 × 170 × 170 mm' },
          { name: 'Pratham Desktop', slug: 'pratham-desktop', spec: '200 × 200 × 250 mm' },
          { name: 'Pratham 3.0', slug: 'pratham-3', spec: '300 × 300 × 300 mm' },
          { name: 'Pratham 5.0', slug: 'pratham-5', spec: '500 × 500 × 500 mm' },
          { name: 'Pratham 6.0', slug: 'pratham-6', spec: '600 × 600 × 600 mm' },
          { name: 'Pratham X (600)', slug: 'pratham-x-600', spec: '1000 × 1000 × 600 mm' },
          { name: 'Pratham X (1000)', slug: 'pratham-x', spec: '1000 × 1000 × 1000 mm (1 m³)' },
          { name: 'Pratham 3 Rapid', slug: 'pratham-3-rapid', spec: '350 × 350 × 350 mm | 500 mm/s', badge: 'Featured' },
        ],
      },
      {
        id: 'dlp',
        label: 'DLP 3D Printers',
        route: '/products/dlp-3d-printers',
        description: 'High-precision resin systems for jewellery casting and ultra-fine precision.',
        products: [
          { name: 'EKA HT', slug: 'eka-ht', spec: 'Jewellery Direct Casting' },
          { name: 'EKA XL', slug: 'eka-xl', spec: 'Large Format Jewellery' },
          { name: 'EKA XLE', slug: 'eka-xle', spec: 'Engineering Precision' },
        ],
      },
      {
        id: 'lcd',
        label: 'Industrial LCD',
        route: '/products/industrial-lcd-3d-printers',
        description: 'Ultra-high resolution 8K–16K monochrome masking arrays.',
        products: [
          { name: 'EKA GT MAX', slug: 'eka-gt-max', spec: 'Engineering LCD Production' },
          { name: 'EKA F1 16K', slug: 'eka-f1-16k', spec: '16K Ultra-Fine Detailing', badge: '16K Micro' },
        ],
      },
      {
        id: 'scanners',
        label: '3D Scanners',
        route: '/products/3d-scanners',
        description: 'Professional optical and laser scanners for reverse engineering and inspection.',
        products: [
          { name: '3DeVOK MT', slug: '3devok-mt', spec: '0.04 mm • 34 Blue + 22 IR Lasers', badge: 'Flagship' },
          { name: '3DeVOK MQ', slug: '3devok-mq', spec: '0.08 mm • 24-Bit Color • Wireless Ready', badge: 'Color 3D' },
          { name: 'EINSTAR', slug: 'einscan', spec: 'Handheld Structured Light Scanner', badge: 'Portable' },
        ],
      },
      {
        id: 'filaments',
        label: '3D Printer Filaments',
        route: '/products/filaments',
        description: 'Make3D genuine 1.75 mm PLA and PLA+ filaments across 8 vivid colours.',
        products: [
          { name: 'PLA White (1 KG)', slug: 'filaments/pla-white-1kg-175mm', spec: '1.75 mm • Easy Print', badge: 'Popular' },
          { name: 'PLA+ Grey / Silver', slug: 'filaments/plaplus-grey-silver-1kg-175mm', spec: '1.75 mm • High Toughness' },
          { name: 'PLA+ Black', slug: 'filaments/plaplus-black-1kg-175mm', spec: '1.75 mm • Pro Matte', badge: 'Top Rated' },
          { name: 'PLA+ Blue', slug: 'filaments/plaplus-blue-1kg-175mm', spec: '1.75 mm • Vibrant Finish' },
          { name: 'PLA+ Gold', slug: 'filaments/plaplus-gold-1kg-175mm', spec: '1.75 mm • Metallic Finish' },
          { name: 'PLA+ Red', slug: 'filaments/plaplus-red-1kg-175mm', spec: '1.75 mm • High Strength' },
        ],
      },
    ],
  },
  shopPage: {
    pageTitle: 'Official Hardware & Software Store',
    pageSubtitle: 'Genuine 3D printers, precision scanners, certified CAD licenses, and high-performance filaments backed by authorized manufacturer warranty.',
    announcementBadge: 'Direct Factory Distribution',
    announcementText: 'Authorized sales partner for Make3D, Graebert ARES, Trimble SketchUp, Chaos, and 3DeVOK across India.',
  },
}

const STORAGE_KEY = 'leniva_navigation_config'

export const getStoredNavigationConfig = (): MasterNavigationConfig => {
  if (typeof window === 'undefined') return DEFAULT_NAVIGATION_CONFIG
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    let parsed: any = null
    if (raw) {
      try {
        parsed = JSON.parse(raw)
      } catch {
        // ignore
      }
    }

    const config: MasterNavigationConfig = {
      shopDropdown: {
        ...DEFAULT_NAVIGATION_CONFIG.shopDropdown,
        ...(parsed?.shopDropdown || {}),
        cards: parsed?.shopDropdown?.cards || DEFAULT_NAVIGATION_CONFIG.shopDropdown.cards,
        shortcuts: parsed?.shopDropdown?.shortcuts || DEFAULT_NAVIGATION_CONFIG.shopDropdown.shortcuts,
      },
      cadMegaMenu: {
        ...DEFAULT_NAVIGATION_CONFIG.cadMegaMenu,
        ...(parsed?.cadMegaMenu || {}),
        categories: (parsed?.cadMegaMenu?.categories || DEFAULT_NAVIGATION_CONFIG.cadMegaMenu.categories).map((c: any) => ({
          ...c,
          products: [...c.products],
        })),
      },
      hardwareMegaMenu: {
        ...DEFAULT_NAVIGATION_CONFIG.hardwareMegaMenu,
        ...(parsed?.hardwareMegaMenu || {}),
        categories: (parsed?.hardwareMegaMenu?.categories || DEFAULT_NAVIGATION_CONFIG.hardwareMegaMenu.categories).map((c: any) => ({
          ...c,
          products: [...c.products],
        })),
      },
      shopPage: {
        ...DEFAULT_NAVIGATION_CONFIG.shopPage,
        ...(parsed?.shopPage || {}),
      },
    }

    const normalizeNavImg = (img?: string, fallback = '/images/software/ares-commander.jpg'): string => {
      if (!img || typeof img !== 'string') return fallback
      const trimmed = img.trim()
      if (!trimmed || trimmed === '/images/ares-standard/ares-standard-hero.jpg') {
        return '/images/software/ares-standard.jpg'
      }
      return trimmed
    }

    // Build a lookup of live visual hero images from draft + published visual payloads
    const liveVisualHeroBySlug = new Map<string, string>()
    try {
      const collectFromVisualMap = (storageKey: string) => {
        const rawMap = localStorage.getItem(storageKey)
        if (!rawMap) return
        const parsedMap = JSON.parse(rawMap)
        if (!parsedMap || typeof parsedMap !== 'object') return
        for (const [pKey, payload] of Object.entries<any>(parsedMap)) {
          if (!payload || typeof payload !== 'object') continue
          const img =
            payload?.elementOverrides?.['hero.image']?.src ||
            payload?.elementOverrides?.['auto:img:0']?.src ||
            payload?.dataOverrides?.hero?.image ||
            payload?.dataOverrides?.hero?.heroImage
          if (typeof img === 'string' && img.trim()) {
            const cleanSlug = pKey.replace(/^(printer_|cad_|scanner_|filament_)/, '').replace(/_/g, '-').toLowerCase()
            liveVisualHeroBySlug.set(pKey.toLowerCase(), img.trim())
            liveVisualHeroBySlug.set(cleanSlug, img.trim())
          }
        }
      }
      collectFromVisualMap('leniva_cad_visual_published_v1')
      collectFromVisualMap('leniva_cad_visual_drafts_v1')
    } catch {}

    const readDeletedSet = (storageKey: string): Set<string> => {
      const set = new Set<string>()
      try {
        const arr = JSON.parse(localStorage.getItem(storageKey) || '[]')
        if (Array.isArray(arr)) {
          for (const k of arr) {
            if (typeof k === 'string') {
              set.add(k.toLowerCase())
              set.add(k.replace(/^(printer_|cad_|scanner_|filament_)/, '').replace(/_/g, '-').toLowerCase())
            }
          }
        }
      } catch {}
      return set
    }
    const deletedCadKeys = readDeletedSet('leniva_deleted_cad_keys')
    const deletedHardwareKeys = new Set<string>([
      ...readDeletedSet('leniva_deleted_printer_keys'),
      ...readDeletedSet('leniva_deleted_scanner_keys'),
    ])

    const resolveSlugImg = (slug: string, fallbackImg?: string, defaultFallback = '/images/software/ares-commander.jpg') => {
      const clean = (slug || '').replace(/^\/+products\/+/, '').replace(/^\/+/, '').toLowerCase()
      const under = clean.replace(/-/g, '_')
      const live = liveVisualHeroBySlug.get(clean) || liveVisualHeroBySlug.get(under)
      if (live) return normalizeNavImg(live, defaultFallback)
      return normalizeNavImg(fallbackImg, defaultFallback)
    }

    // Merge custom products from main products catalog + custom CAD/printer/scanner lists into mega menu categories
    try {
      const combinedItems: any[] = []
      const catalogRaw = localStorage.getItem('leniva_admin_products_catalog')
      if (catalogRaw) {
        const catalog = JSON.parse(catalogRaw)
        if (Array.isArray(catalog)) combinedItems.push(...catalog)
      }
      for (const customKey of ['leniva_custom_cad_products', 'leniva_custom_printer_products', 'leniva_custom_scanner_products']) {
        try {
          const customList = JSON.parse(localStorage.getItem(customKey) || '[]')
          if (Array.isArray(customList)) {
            for (const c of customList) {
              if (!c || !c.name) continue
              const cSlug = (c.route || c.key || '').replace(/^\/+products\/+/, '').replace(/^\/+/, '').replace(/_/g, '-')
              combinedItems.push({
                id: c.key || cSlug,
                slug: cSlug,
                name: c.name,
                brand: c.brand || '',
                category: c.category || (customKey.includes('cad') ? 'CAD Software' : customKey.includes('scanner') ? '3D Scanners' : '3D Printers'),
                technology: customKey.includes('cad') ? 'CAD Software' : customKey.includes('scanner') ? '3D Scanner' : c.category || '',
                tagline: c.tagline || c.headline || c.category || '',
                hero_image: c.heroImage || c.hero_image,
                badge: c.badge,
              })
            }
          }
        } catch {}
      }

      for (const item of combinedItems) {
        const cat = (item.category || '').toLowerCase()
        const tech = (item.technology || '').toLowerCase()
        const brand = (item.brand || '').toLowerCase()
        const name = (item.name || '').toLowerCase()
        const slug = item.slug || item.id
        if (!slug || !item.name) continue
        const cleanSlug = slug.replace(/^\/+products\/+/, '').replace(/^\/+/, '')

        // Check if CAD Software
        const isCad =
          cat.includes('cad') ||
          cat.includes('software') ||
          tech.includes('cad') ||
          tech.includes('software') ||
          brand.includes('graebert') ||
          brand.includes('trimble') ||
          brand.includes('chaos') ||
          name.includes('ares') ||
          name.includes('sketchup') ||
          name.includes('v-ray') ||
          name.includes('vray') ||
          name.includes('enscape') ||
          name.includes('corona')

        const relevantDeleted = isCad ? deletedCadKeys : deletedHardwareKeys
        if (relevantDeleted.has(cleanSlug.toLowerCase()) || relevantDeleted.has((item.id || '').toLowerCase())) continue

        if (isCad) {
          let targetBrandId: 'ares' | 'sketchup' | 'chaos' = 'ares'
          if (brand.includes('trimble') || name.includes('sketchup')) targetBrandId = 'sketchup'
          else if (
            brand.includes('chaos') ||
            name.includes('v-ray') ||
            name.includes('vray') ||
            name.includes('enscape') ||
            name.includes('corona')
          ) {
            targetBrandId = 'chaos'
          }

          const targetCat = config.cadMegaMenu.categories.find(c => c.id === targetBrandId)
          if (targetCat) {
            const alreadyExists = targetCat.products.some(
              p => p.slug.replace(/^\/+products\/+/, '').replace(/^\/+/, '').toLowerCase() === cleanSlug.toLowerCase() || p.name.toLowerCase() === name
            )
            if (!alreadyExists) {
              targetCat.products.push({
                name: item.name,
                slug: cleanSlug,
                spec: item.tagline || 'Engineering Software',
                image: resolveSlugImg(cleanSlug, item.hero_image, '/images/software/ares-commander.jpg'),
                badge: item.badge,
              })
            }
          }
        } else {
          // Hardware: 3D Printers & Scanners & Filaments
          let targetHwId: 'fdm' | 'dlp' | 'lcd' | 'scanners' | 'filaments' = 'fdm'
          if (cat.includes('filament') || tech.includes('material') || cat.includes('material')) targetHwId = 'filaments'
          else if (
            cat.includes('scanner') ||
            tech.includes('scanner') ||
            name.includes('scanner') ||
            name.includes('devok') ||
            name.includes('einscan')
          ) {
            targetHwId = 'scanners'
          } else if (cat.includes('dlp') || tech.includes('dlp') || name.includes('dlp')) {
            targetHwId = 'dlp'
          } else if (cat.includes('lcd') || tech.includes('lcd') || name.includes('lcd')) {
            targetHwId = 'lcd'
          }

          const targetCat = config.hardwareMegaMenu.categories.find(c => c.id === targetHwId)
          if (targetCat) {
            const alreadyExists = targetCat.products.some(
              p => p.slug.replace(/^\/+products\/+/, '').replace(/^\/+/, '').toLowerCase() === cleanSlug.toLowerCase() || p.name.toLowerCase() === name
            )
            if (!alreadyExists) {
              targetCat.products.push({
                name: item.name,
                slug: targetHwId === 'filaments' ? `shop/filaments/${cleanSlug}` : cleanSlug,
                spec: item.tagline || (targetHwId === 'filaments' ? '3D Filament' : 'Additive System'),
                image: resolveSlugImg(cleanSlug, item.hero_image, '/images/products/pratham-mini.png'),
                badge: item.badge,
              })
            }
          }
        }
      }
    } catch {
      // ignore
    }

    // Ensure core default CAD mega-menu products (e.g. ARES Commander) are never dropped unless explicitly deleted
    for (const defCat of DEFAULT_NAVIGATION_CONFIG.cadMegaMenu.categories) {
      const targetCat = config.cadMegaMenu.categories.find(c => c.id === defCat.id)
      if (!targetCat) continue
      defCat.products.forEach((defProd, defIdx) => {
        const cleanDefSlug = defProd.slug.replace(/^\/+products\/+/, '').replace(/^\/+/, '').toLowerCase()
        if (deletedCadKeys.has(cleanDefSlug) || deletedCadKeys.has(cleanDefSlug.replace(/-/g, '_'))) return
        const exists = targetCat.products.some(
          p => p.slug.replace(/^\/+products\/+/, '').replace(/^\/+/, '').toLowerCase() === cleanDefSlug
        )
        if (!exists) {
          targetCat.products.splice(Math.min(defIdx, targetCat.products.length), 0, { ...defProd })
        }
      })
    }

    // Filter deleted keys & resolve live visual hero images for all mega-menu items
    config.cadMegaMenu.categories = config.cadMegaMenu.categories.map(cat => ({
      ...cat,
      products: cat.products
        .filter(p => {
          const clean = (p.slug || '').replace(/^\/+products\/+/, '').replace(/^\/+/, '').toLowerCase()
          return !deletedCadKeys.has(clean) && !deletedCadKeys.has(clean.replace(/-/g, '_'))
        })
        .map(p => ({
          ...p,
          image: resolveSlugImg(p.slug, p.image, '/images/software/ares-commander.jpg'),
        })),
    }))

    config.hardwareMegaMenu.categories = config.hardwareMegaMenu.categories.map(cat => ({
      ...cat,
      products: cat.products
        .filter(p => {
          const clean = (p.slug || '').replace(/^\/+products\/+/, '').replace(/^\/+/, '').toLowerCase()
          return !deletedHardwareKeys.has(clean) && !deletedHardwareKeys.has(clean.replace(/-/g, '_'))
        })
        .map(p => ({
          ...p,
          image: resolveSlugImg(p.slug, p.image, '/images/products/pratham-mini.png'),
        })),
    }))

    return config
  } catch {
    return DEFAULT_NAVIGATION_CONFIG
  }
}

export const saveStoredNavigationConfig = (config: MasterNavigationConfig): void => {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
    window.dispatchEvent(new Event('leniva_nav_config_updated'))
  } catch {
    // ignore
  }
}

export const resetStoredNavigationConfig = (): MasterNavigationConfig => {
  if (typeof window === 'undefined') return DEFAULT_NAVIGATION_CONFIG
  try {
    localStorage.removeItem(STORAGE_KEY)
    window.dispatchEvent(new Event('leniva_nav_config_updated'))
  } catch {
    // ignore
  }
  return DEFAULT_NAVIGATION_CONFIG
}

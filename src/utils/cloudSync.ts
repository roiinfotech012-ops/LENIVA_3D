const UPDATED_AT_KEY = 'leniva_cms_sync_ts_v3'

export const SYNCED_CMS_KEYS = [
  'leniva_site_settings',
  'leniva_home_page_content_v1',
  'leniva_about_page_content_v1',
  'leniva_navigation_config',
  'leniva_admin_blogs_catalog',
  'leniva_custom_cad_products',
  'leniva_deleted_cad_keys',
  'leniva_custom_printer_products',
  'leniva_deleted_printer_keys',
  'leniva_custom_scanner_products',
  'leniva_deleted_scanner_keys',
  'leniva_admin_password',
  'filament_product_gold',
  'filament_product_grey_silver',
  'leniva_admin_quotes',
  'leniva_admin_contacts',
  'leniva_admin_enquiries',
  'leniva_admin_products_catalog',
  'leniva_cad_software_edits',
  'leniva_cad_visual_published_v1',
] as const

const ADMIN_CONTENT_CHECK_KEYS = [
  'leniva_admin_products_catalog',
  'leniva_cad_software_edits',
  'leniva_cad_visual_published_v1',
  'leniva_custom_cad_products',
  'leniva_deleted_cad_keys',
  'leniva_custom_printer_products',
  'leniva_deleted_printer_keys',
  'leniva_custom_scanner_products',
  'leniva_deleted_scanner_keys',
  'leniva_home_page_content_v1',
  'leniva_about_page_content_v1',
  'leniva_navigation_config',
  'leniva_admin_blogs_catalog',
  'leniva_admin_password',
  'leniva_admin_quotes',
  'leniva_admin_contacts',
  'leniva_admin_enquiries',
] as const

const COMPACT_INLINE_KEYS = [
  'leniva_admin_password',
  'leniva_site_settings',
  'leniva_admin_products_catalog',
  'leniva_admin_blogs_catalog',
  'leniva_cad_software_edits',
  'leniva_cad_visual_published_v1',
  'leniva_custom_cad_products',
  'leniva_deleted_cad_keys',
  'leniva_custom_printer_products',
  'leniva_deleted_printer_keys',
  'leniva_custom_scanner_products',
  'leniva_deleted_scanner_keys',
  'leniva_home_page_content_v1',
  'leniva_about_page_content_v1',
  'leniva_navigation_config',
  'leniva_admin_quotes',
  'leniva_admin_contacts',
  'leniva_admin_enquiries',
] as const

const SYNCED_KEY_SET = new Set<string>(SYNCED_CMS_KEYS)
const explicitlyResetKeys = new Set<string>()
let lastKnownCloudKeys: Record<string, string> = {}

let rawGetItem: (key: string) => string | null = key =>
  typeof window !== 'undefined' ? window.localStorage.getItem(key) : null
let rawSetItem: (key: string, value: string) => void = (key, value) => {
  if (typeof window !== 'undefined') window.localStorage.setItem(key, value)
}
let rawRemoveItem: (key: string) => void = key => {
  if (typeof window !== 'undefined') window.localStorage.removeItem(key)
}

let isApplyingRemoteSync = false
let isInterceptorInstalled = false
let pushDebounceTimer: ReturnType<typeof setTimeout> | null = null
let activePushPromise: Promise<boolean> | null = null

export function dispatchAllCmsUpdatedEvents() {
  if (typeof window === 'undefined') return
  const events = [
    'leniva_products_catalog_updated',
    'leniva_cad_edits_updated',
    'leniva_cad_visual_updated',
    'leniva_home_content_updated',
    'leniva_about_content_updated',
    'leniva_nav_config_updated',
    'leniva_blogs_catalog_updated',
    'leniva_site_settings_updated',
    'leniva_cloud_cms_synced',
  ]
  for (const evt of events) {
    try {
      window.dispatchEvent(new Event(evt))
    } catch {
      // ignore
    }
  }
}

let syncBroadcastChannel: BroadcastChannel | null = null
try {
  if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
    syncBroadcastChannel = new BroadcastChannel('leniva_cms_sync_channel')
    syncBroadcastChannel.onmessage = (event) => {
      if (event.data?.type === 'SYNC_NOW') {
        pullCmsStateFromCloud(true).catch(() => false)
      }
    }
  }
} catch {
  // ignore
}

function isOnAdminRoute(): boolean {
  if (typeof window === 'undefined') return false
  const p = (window.location.pathname || '').toLowerCase()
  const h = (window.location.hash || '').toLowerCase()
  return p.includes('/admin') || h.includes('admin')
}

function installStorageInterceptor() {
  if (typeof window === 'undefined' || isInterceptorInstalled) return
  isInterceptorInstalled = true

  rawGetItem = window.localStorage.getItem.bind(window.localStorage)
  rawSetItem = window.localStorage.setItem.bind(window.localStorage)
  rawRemoveItem = window.localStorage.removeItem.bind(window.localStorage)

  window.localStorage.setItem = function (key: string, value: string) {
    const prev = rawGetItem(key)
    try {
      rawSetItem(key, value)
    } catch {
      // Automatically free non-critical caches (old revisions / stale drafts / duplicate catalog base64) on QuotaExceededError and retry
      if (key !== 'leniva_cad_visual_revisions_v1') {
        try { rawRemoveItem('leniva_cad_visual_revisions_v1') } catch {}
      }
      if (key !== 'leniva_cad_visual_drafts_v1' && key !== 'leniva_cad_visual_revisions_v1') {
        try { rawRemoveItem('leniva_cad_visual_drafts_v1') } catch {}
      }
      try {
        rawSetItem(key, value)
      } catch {
        if (key !== 'leniva_admin_products_catalog') {
          try {
            const rawCat = rawGetItem('leniva_admin_products_catalog')
            if (rawCat) {
              const parsedCat = JSON.parse(rawCat)
              if (Array.isArray(parsedCat)) {
                const compacted = parsedCat.map((item: any) => {
                  if (!item) return item
                  const next = { ...item }
                  if (typeof next.hero_image === 'string' && next.hero_image.startsWith('data:image/') && next.hero_image.length > 4000) {
                    delete next.hero_image
                  }
                  if (Array.isArray(next.images)) {
                    next.images = next.images.filter((img: any) => !(typeof img === 'string' && img.startsWith('data:image/') && img.length > 4000))
                  }
                  return next
                })
                rawSetItem('leniva_admin_products_catalog', JSON.stringify(compacted))
              }
            }
          } catch {}
        }
        rawSetItem(key, value)
      }
    }
    if (!isApplyingRemoteSync && SYNCED_KEY_SET.has(key) && prev !== value) {
      explicitlyResetKeys.delete(key)
      const now = Date.now()
      try {
        rawSetItem(UPDATED_AT_KEY, String(now))
        rawSetItem('leniva_cms_dirty_ts_v1', String(now))
      } catch {}
      scheduleCloudPush()
    }
  }

  window.localStorage.removeItem = function (key: string) {
    rawRemoveItem(key)
    if (!isApplyingRemoteSync && SYNCED_KEY_SET.has(key)) {
      explicitlyResetKeys.add(key)
      const now = Date.now()
      try {
        rawSetItem(UPDATED_AT_KEY, String(now))
        rawSetItem('leniva_cms_dirty_ts_v1', String(now))
      } catch {}
      scheduleCloudPush()
    }
  }
}

function scheduleCloudPush() {
  if (pushDebounceTimer) clearTimeout(pushDebounceTimer)
  pushDebounceTimer = setTimeout(() => {
    pushCmsStateToCloud().catch(err => {
      console.warn('Background cloud CMS push warning:', err)
    })
  }, 1200)
}

export function collectLocalCmsSnapshot(): {
  updatedAt: number
  keys: Record<string, string>
  hasAdminCustomizations: boolean
} {
  const keys: Record<string, string> = { ...lastKnownCloudKeys }
  let hasAdminCustomizations = false

  for (const k of ADMIN_CONTENT_CHECK_KEYS) {
    const val = rawGetItem(k)
    if (val !== null && val !== '') {
      hasAdminCustomizations = true
    }
  }

  for (const k of SYNCED_CMS_KEYS) {
    if (explicitlyResetKeys.has(k)) {
      keys[k] = '__RESET__'
    } else {
      const val = rawGetItem(k)
      if (val !== null && val !== '') {
        keys[k] = val
      }
    }
  }

  const storedTs = Number(rawGetItem(UPDATED_AT_KEY) || '0')
  return {
    updatedAt: storedTs || Date.now(),
    keys,
    hasAdminCustomizations,
  }
}

export async function pushCmsStateToCloud(options?: { isEnquirySubmission?: boolean }): Promise<boolean> {
  if (typeof window === 'undefined') return false
  if (pushDebounceTimer) {
    clearTimeout(pushDebounceTimer)
    pushDebounceTimer = null
  }

  const doPush = async (): Promise<boolean> => {
    try {
      const updatedAt = Date.now()
      rawSetItem(UPDATED_AT_KEY, String(updatedAt))

      const { keys } = collectLocalCmsSnapshot()

      // Immediately notify any open tabs/windows on the same browser in 0ms
      try {
        syncBroadcastChannel?.postMessage({ type: 'SYNC_NOW', updatedAt })
      } catch {}

      // Clean out __RESET__ for Bytebin/Restful storage while keeping it for /api/cms merge
      const cleanMergedKeys: Record<string, string> = {}
      const deltaKeys: Record<string, string> = {}
      for (const [k, v] of Object.entries(keys)) {
        if (v !== '__RESET__' && typeof v === 'string' && v.length > 0) {
          cleanMergedKeys[k] = v
          if (lastKnownCloudKeys[k] !== v) {
            deltaKeys[k] = v
          }
        } else if (v === '__RESET__') {
          deltaKeys[k] = '__RESET__'
        }
      }
      const keysToSend = Object.keys(deltaKeys).length > 0 ? deltaKeys : keys

      // Save to /api/cms (persists to PostgreSQL / server store)
      const res = await fetch('/api/cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          updatedAt,
          keys: keysToSend,
          isEnquirySubmission: !!options?.isEnquirySubmission,
        }),
        signal: AbortSignal.timeout(25000),
      }).catch(() => null)

      let isSuccess = false
      if (res && res.ok) {
        const ct = res.headers.get('content-type') || ''
        if (ct.includes('application/json')) {
          try {
            const data = await res.json()
            if (data && data.success) {
              isSuccess = true
            }
          } catch {
            isSuccess = false
          }
        }
      }

      if (isSuccess) {
        lastKnownCloudKeys = { ...cleanMergedKeys }
        lastConfirmedServerUpdatedAt = updatedAt
        explicitlyResetKeys.clear()
        try {
          rawRemoveItem('leniva_cms_dirty_ts_v1')
          syncBroadcastChannel?.postMessage({ type: 'SYNC_NOW', updatedAt })
        } catch {
          // ignore
        }
      }
      return isSuccess
    } catch (err) {
      console.warn('Failed to push CMS state to cloud:', err)
      return false
    }
  }

  const prev = activePushPromise
  const nextPromise = (prev ? prev.catch(() => false) : Promise.resolve(false)).then(doPush)
  activePushPromise = nextPromise
  return nextPromise
}

export interface StoredQuoteRecord {
  id: number
  name: string
  email: string
  phone: string
  company: string
  service_or_product: string
  quantity: string
  timeline: string
  message: string
  status: string
  created_at: string
  notes?: string
  enquiry_type?: 'quote' | 'demo' | 'consultation' | 'trial' | 'contact' | 'brochure'
}

export interface StoredContactRecord {
  id: number
  name: string
  email: string
  phone: string
  subject: string
  message: string
  status: string
  created_at: string
  notes?: string
  enquiry_type?: 'quote' | 'demo' | 'consultation' | 'trial' | 'contact' | 'brochure'
}

export const DEFAULT_INITIAL_QUOTES: StoredQuoteRecord[] = [
  {
    id: 101,
    name: 'Rajesh Sharma',
    email: 'r.sharma@tata-advanced.com',
    phone: '+91 98450 12345',
    company: 'Tata Advanced Engineering',
    service_or_product: '3DeVOK MQ High-Accuracy Scanner',
    quantity: '2 Units',
    timeline: 'Within 2 Weeks',
    message: 'Looking for metrology grade scanning of automotive sheet metal dies with inspection reports.',
    status: 'pending',
    created_at: '2026-10-20T09:00:00.000Z',
    notes: 'Requires on-site demo in Bengaluru',
  },
  {
    id: 102,
    name: 'Pooja Verma',
    email: 'pooja.verma@titan.co.in',
    phone: '+91 97123 45678',
    company: 'Titan Jewellery Division',
    service_or_product: 'EKA HT DLP 3D Printer',
    quantity: '1 Unit',
    timeline: 'Immediate',
    message: 'Inquiring regarding high-precision wax direct casting resin parameters and machine delivery.',
    status: 'in_review',
    created_at: '2026-10-19T14:30:00.000Z',
    notes: 'Sent DLP sample pack via courier',
  },
  {
    id: 103,
    name: 'Vikram Patel',
    email: 'v.patel@bharatforge.com',
    phone: '+91 99234 56789',
    company: 'Bharat Forge Ltd',
    service_or_product: 'Pratham X1000 Industrial FDM',
    quantity: '1 Unit',
    timeline: '1 Month',
    message: 'Need 1-meter single piece printing for carbon-fiber nylon jigs on assembly conveyor.',
    status: 'contacted',
    created_at: '2026-10-18T11:15:00.000Z',
    notes: 'Scheduled video call with technical director',
  },
]

export const DEFAULT_INITIAL_CONTACTS: StoredContactRecord[] = [
  {
    id: 201,
    name: 'Dr. Anand Ramanathan',
    email: 'anand.r@iitb.ac.in',
    phone: '+91 98190 23456',
    subject: 'Academic Center of Excellence Quotation',
    message: 'IIT Bombay design lab seeks quote for 3D scanner suite and CAD onboarding software package.',
    status: 'unread',
    created_at: '2026-10-20T10:20:00.000Z',
  },
  {
    id: 202,
    name: 'Karthik Sundaram',
    email: 'karthik@precisiondies.in',
    phone: '+91 94440 98765',
    subject: 'ARES Mechanical Multi-Seat License Quote',
    message: 'Requesting volume quotation for 5 perpetual licenses of ARES Mechanical for our Coimbatore drafting cell.',
    status: 'read',
    created_at: '2026-10-19T08:45:00.000Z',
  },
]

export function getStoredQuotes(): StoredQuoteRecord[] {
  try {
    const raw = rawGetItem('leniva_admin_quotes')
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        return parsed
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_INITIAL_QUOTES
}

export function saveStoredQuotes(quotes: StoredQuoteRecord[]): void {
  try {
    window.localStorage.setItem('leniva_admin_quotes', JSON.stringify(quotes))
  } catch {
    // ignore
  }
}

export function getStoredContacts(): StoredContactRecord[] {
  try {
    const raw = rawGetItem('leniva_admin_contacts')
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        return parsed
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_INITIAL_CONTACTS
}

export function saveStoredContacts(contacts: StoredContactRecord[]): void {
  try {
    window.localStorage.setItem('leniva_admin_contacts', JSON.stringify(contacts))
  } catch {
    // ignore
  }
}

// ─── Centralized Enquiry Record Definition ──────────────────────────────────
export interface StoredEnquiryRecord {
  id: number
  enquiry_number: string
  customer_name: string
  email: string
  phone: string
  company_name?: string
  city?: string
  enquiry_type: string
  product_service_name: string
  subject?: string
  message?: string
  source_page?: string
  source_url?: string
  status: 'New' | 'Contacted' | 'Pending' | 'Converted' | 'Closed'
  admin_notes?: string
  follow_up_date?: string
  email_notification_status: 'sent' | 'pending' | 'failed' | 'retrying'
  email_error?: string | null
  email_message_id?: string | null
  email_sent_at?: string | null
  submitted_date?: string
  submitted_time?: string
  created_at: string
  updated_at?: string
}

export const DEFAULT_INITIAL_ENQUIRIES: StoredEnquiryRecord[] = [
  {
    id: 1001,
    enquiry_number: 'LEN001',
    customer_name: 'Rahul Sharma',
    email: 'rahul.sharma@aerodesign.in',
    phone: '9876543210',
    company_name: 'Aero Design Tech',
    city: 'Bengaluru',
    enquiry_type: 'Product Enquiry',
    product_service_name: 'ARES Commander',
    subject: 'Product Pricing and Demo Request',
    message: 'I would like to know more about the product specifications, pricing, and availability.',
    source_page: 'ARES Commander Product Page',
    source_url: 'https://www.leniva3d.com/products/ares-commander',
    status: 'New',
    admin_notes: 'Requested perpetual license quote and 30-day evaluation walkthrough.',
    follow_up_date: '2026-10-29',
    email_notification_status: 'sent',
    email_sent_at: '2026-10-27T08:30:00.000Z',
    submitted_date: '27 Oct 2026',
    submitted_time: '02:00 PM',
    created_at: '2026-10-27T08:30:00.000Z',
  },
  {
    id: 1002,
    enquiry_number: 'LEN002',
    customer_name: 'Priya Rao',
    email: 'priya.rao@automotiveinnovations.com',
    phone: '9876543211',
    company_name: 'Automotive Innovations',
    city: 'Pune',
    enquiry_type: 'Contact Enquiry',
    product_service_name: 'General Solutions & 3D Scanners',
    subject: '3D Scanning & Reverse Engineering Consultation',
    message: 'Seeking handheld 3D scanning demo for casting inspection and CAD model generation.',
    source_page: 'Contact Us',
    source_url: 'https://www.leniva3d.com/contact',
    status: 'Pending',
    admin_notes: 'Assigned to technical sales engineer.',
    follow_up_date: '2026-10-28',
    email_notification_status: 'sent',
    email_sent_at: '2026-10-27T07:15:00.000Z',
    submitted_date: '27 Oct 2026',
    submitted_time: '12:45 PM',
    created_at: '2026-10-27T07:15:00.000Z',
  },
]

export function getStoredEnquiries(): StoredEnquiryRecord[] {
  try {
    const raw = rawGetItem('leniva_admin_enquiries')
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_INITIAL_ENQUIRIES
}

export function saveStoredEnquiries(enquiries: StoredEnquiryRecord[]): void {
  try {
    window.localStorage.setItem('leniva_admin_enquiries', JSON.stringify(enquiries))
  } catch {
    // ignore
  }
}

let lastEnquirySig = ''
let lastEnquiryTs = 0

// ─── Centralized Enquiry Submission Service ─────────────────────────────────
export async function submitCentralizedEnquiry(payload: {
  fullName?: string
  name?: string
  customer_name?: string
  email: string
  phone?: string
  mobile?: string
  company?: string
  company_name?: string
  city?: string
  productOrService?: string
  product_service_name?: string
  quantity?: string
  application?: string
  timeline?: string
  subject?: string
  message?: string
  source?: string
  source_page?: string
  source_url?: string
  enquiryType?: 'quote' | 'demo' | 'consultation' | 'trial' | 'contact' | 'brochure' | string
  enquiry_type?: string
}): Promise<{ success: boolean; message: string; enquiry: StoredEnquiryRecord }> {
  const customerName = (payload.customer_name || payload.fullName || payload.name || 'Valued Customer').trim()
  const email = (payload.email || '').trim()
  const phone = (payload.phone || payload.mobile || '').trim()
  const company = (payload.company_name || payload.company || '').trim()
  const city = (payload.city || '').trim()

  // Prevent accidental double clicks within 500ms
  const sig = `${customerName.toLowerCase()}|${email.toLowerCase()}|${phone}`
  const nowCheck = Date.now()
  if (sig && sig !== '||' && sig === lastEnquirySig && nowCheck - lastEnquiryTs < 500) {
    const existingList = getStoredEnquiries()
    return {
      success: true,
      message: 'Thank you for contacting Leniva 3D. Your enquiry has been submitted successfully. Our team will get back to you shortly.',
      enquiry: existingList[0] || ({} as any),
    }
  }
  lastEnquirySig = sig
  lastEnquiryTs = nowCheck

  // Pull latest cloud state so multi-device enquiries don't collide
  try {
    await Promise.race([
      pullCmsStateFromCloud(),
      new Promise(resolve => setTimeout(resolve, 800)),
    ])
  } catch {
    // ignore
  }

  // Derive source page and contextual product name
  const currentPath = typeof window !== 'undefined' ? window.location.pathname : ''
  const currentTitle = typeof document !== 'undefined' ? document.title.split('|')[0].split('–')[0].trim() : ''
  
  const sourcePage = payload.source_page || payload.source || currentTitle || 'Website'
  const sourceUrl = payload.source_url || (typeof window !== 'undefined' ? window.location.href : '')

  let productName = payload.product_service_name || payload.productOrService || ''
  if (!productName || productName === 'Website Enquiry' || productName === 'General') {
    if (currentPath.includes('ares-commander')) productName = 'ARES Commander'
    else if (currentPath.includes('ares-standard')) productName = 'ARES Standard'
    else if (currentPath.includes('ares-mechanical')) productName = 'ARES Mechanical'
    else if (currentPath.includes('ares-electrical')) productName = 'ARES Electrical'
    else if (currentPath.includes('ares-kudo')) productName = 'ARES Kudo'
    else if (currentPath.includes('ares-touch')) productName = 'ARES Touch'
    else if (currentPath.includes('sketchup-pro-advanced')) productName = 'SketchUp Pro Advanced'
    else if (currentPath.includes('sketchup-studio')) productName = 'SketchUp Studio'
    else if (currentPath.includes('sketchup-pro-scan')) productName = 'SketchUp Pro + 3D Scanner'
    else if (currentPath.includes('sketchup-pro')) productName = 'SketchUp Pro'
    else if (currentPath.includes('enscape')) productName = 'Enscape Real-Time Rendering'
    else if (currentPath.includes('vray') || currentPath.includes('v-ray')) productName = 'Chaos V-Ray'
    else if (currentPath.includes('corona')) productName = 'Chaos Corona'
    else if (currentPath.includes('eka-f1-16k')) productName = 'Eka F1 16K 3D Printer'
    else if (currentPath.includes('eka-gt-max')) productName = 'Eka GT Max 3D Printer'
    else if (currentPath.includes('einscan')) productName = 'EinScan 3D Scanner'
    else if (currentPath.includes('devok')) productName = 'Devok Dental 3D Printer'
    else if (currentPath.includes('filaments')) productName = 'Industrial 3D Filaments'
    else if (currentPath.includes('services')) productName = '3D Printing & Scanning Engineering Services'
    else if (currentPath.includes('contact')) productName = 'General Enquiry / Leniva Support'
    else productName = currentTitle || 'Leniva 3D CAD & Additive Solutions'
  }

  // Detect enquiry type with high precision
  const combined = `${productName} ${payload.subject || ''} ${sourcePage} ${payload.message || ''} ${payload.enquiryType || ''} ${payload.enquiry_type || ''}`.toLowerCase()
  let detectedType = 'Quote / RFQ'
  let normalizedQuoteType: 'trial' | 'demo' | 'consultation' | 'contact' | 'quote' | 'brochure' = 'quote'

  if (
    payload.enquiryType === 'brochure' ||
    payload.enquiry_type === 'brochure' ||
    combined.includes('brochure') ||
    combined.includes('brocher') ||
    combined.includes('datasheet') ||
    combined.includes('catalog')
  ) {
    detectedType = 'Brochure Request'
    normalizedQuoteType = 'brochure'
  } else if (
    payload.enquiryType === 'trial' ||
    payload.enquiry_type === 'trial' ||
    combined.includes('trial') ||
    combined.includes('trail') ||
    combined.includes('try') ||
    combined.includes('evaluation') ||
    combined.includes('30-day') ||
    combined.includes('30 day')
  ) {
    detectedType = 'Free Trial'
    normalizedQuoteType = 'trial'
  } else if (
    payload.enquiryType === 'demo' ||
    payload.enquiry_type === 'demo' ||
    combined.includes('demo') ||
    combined.includes('demonstration')
  ) {
    detectedType = 'Demo Request'
    normalizedQuoteType = 'demo'
  } else if (
    payload.enquiryType === 'consultation' ||
    payload.enquiry_type === 'consultation' ||
    combined.includes('consultation') ||
    combined.includes('engineer') ||
    combined.includes('specialist') ||
    combined.includes('technical call')
  ) {
    detectedType = 'Engineering Consultation'
    normalizedQuoteType = 'consultation'
  } else if (
    payload.enquiryType === 'contact' ||
    payload.enquiry_type === 'contact' ||
    sourcePage.toLowerCase().includes('contact') ||
    combined.includes('contact form') ||
    combined.includes('contact message') ||
    combined.includes('contact us')
  ) {
    detectedType = 'Contact Form'
    normalizedQuoteType = 'contact'
  } else if (payload.enquiry_type && payload.enquiry_type !== 'quote' && payload.enquiry_type !== 'Product Enquiry') {
    detectedType = payload.enquiry_type
    normalizedQuoteType = 'quote'
  }

  const now = new Date()
  const uniqueId = Math.floor(Date.now() / 100) % 100000000
  const dateStr = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
  const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
  const enquiryNumber = `LEN${String(uniqueId).slice(-4)}`

  const newEnquiry: StoredEnquiryRecord = {
    id: uniqueId,
    enquiry_number: enquiryNumber,
    customer_name: customerName,
    email: email,
    phone: phone,
    company_name: company,
    city: city,
    enquiry_type: detectedType,
    product_service_name: productName,
    subject: (payload.subject || `${detectedType} for ${productName}`).trim(),
    message: (payload.message || '').trim(),
    source_page: sourcePage,
    source_url: sourceUrl,
    status: 'New',
    admin_notes: payload.quantity ? `Quantity: ${payload.quantity}` : '',
    follow_up_date: '',
    email_notification_status: 'pending',
    email_error: null,
    email_message_id: null,
    email_sent_at: null,
    submitted_date: dateStr,
    submitted_time: timeStr,
    created_at: now.toISOString(),
    updated_at: now.toISOString(),
  }

  // Also construct legacy mirrored quote and contact records for backward compatibility
  const newQuote: StoredQuoteRecord = {
    id: uniqueId,
    name: customerName,
    email: email,
    phone: phone,
    company: company,
    service_or_product: productName,
    quantity: (payload.quantity || '1').trim(),
    timeline: (payload.timeline || payload.application || 'Immediate').trim(),
    message: (payload.message || '').trim(),
    status: 'pending',
    created_at: now.toISOString(),
    notes: `Submitted via ${sourcePage}`,
    enquiry_type: normalizedQuoteType as any,
  }

  const newContact: StoredContactRecord = {
    id: uniqueId,
    name: customerName,
    email: email,
    phone: phone,
    subject: (payload.subject || `${productName}${company ? ` - ${company}` : ''}`).trim(),
    message: (payload.message || `Requirement: ${productName}`).trim(),
    status: 'unread',
    created_at: now.toISOString(),
    notes: company ? `Company: ${company} | Source: ${sourcePage}` : `Source: ${sourcePage}`,
    enquiry_type: normalizedQuoteType as any,
  }

  // 1. SAVE LOCALLY IMMEDIATELY (DATABASE & CLIENT STORAGE GUARANTEE)
  const currentEnquiries = getStoredEnquiries()
  const updatedEnquiries = [newEnquiry, ...currentEnquiries.filter(e => e.id !== uniqueId)]
  saveStoredEnquiries(updatedEnquiries)

  const currentQuotes = getStoredQuotes()
  const updatedQuotes = [newQuote, ...currentQuotes.filter(q => q.id !== uniqueId)]
  saveStoredQuotes(updatedQuotes)

  const currentContacts = getStoredContacts()
  const updatedContacts = [newContact, ...currentContacts.filter(c => c.id !== uniqueId)]
  saveStoredContacts(updatedContacts)

  rawSetItem(UPDATED_AT_KEY, String(Date.now()))
  dispatchAllCmsUpdatedEvents()

  // Immediately push enquiry to centralized cloud storage so other browsers see it in real-time
  pushCmsStateToCloud({ isEnquirySubmission: true }).catch(() => null)

  // 2. DISPATCH BACKEND API & DIRECT EMAIL TO viju@leniva3d.com
  try {
    const res = await fetch('/api/enquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: uniqueId,
        enquiry_number: enquiryNumber,
        customer_name: customerName,
        email,
        phone,
        company_name: company,
        city,
        enquiry_type: detectedType,
        product_service_name: productName,
        subject: newEnquiry.subject,
        message: newEnquiry.message,
        source_page: sourcePage,
        source_url: sourceUrl,
        quantity: payload.quantity,
        timeline: payload.timeline || payload.application,
      }),
    })

    const ct = res.headers.get('content-type') || ''
    if (res.ok && ct.includes('application/json')) {
      const json = await res.json().catch(() => null)
      if (json) {
        newEnquiry.email_notification_status = json.email_notification_status || 'sent'
        newEnquiry.email_sent_at = json.enquiry?.email_sent_at || new Date().toISOString()
        newEnquiry.email_message_id = json.messageId || null
        newEnquiry.email_error = json.email_error || null

        const refreshed = getStoredEnquiries()
        const match = refreshed.find(e => e.id === uniqueId)
        if (match) {
          match.email_notification_status = newEnquiry.email_notification_status
          match.email_sent_at = newEnquiry.email_sent_at
          match.email_message_id = newEnquiry.email_message_id
          match.email_error = newEnquiry.email_error
          saveStoredEnquiries(refreshed)
          dispatchAllCmsUpdatedEvents()
        }
      }
    } else {
      const refreshed = getStoredEnquiries()
      const match = refreshed.find(e => e.id === uniqueId)
      if (match) {
        match.email_notification_status = 'pending'
        match.email_error = `HTTP ${res.status}: Server error`
        saveStoredEnquiries(refreshed)
      }
    }
  } catch (err: any) {
    console.warn('API enquiry dispatch error:', err)
    const refreshed = getStoredEnquiries()
    const match = refreshed.find(e => e.id === uniqueId)
    if (match) {
      match.email_notification_status = 'pending'
      match.email_error = err?.message || 'Offline'
      saveStoredEnquiries(refreshed)
    }
  }

  // Direct client-side fallback relay to viju@leniva3d.com whenever backend SMTP did not confirm 'sent'
  if (newEnquiry.email_notification_status !== 'sent') {
    try {
      const relayRes = await fetch('https://formsubmit.co/ajax/viju@leniva3d.com', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          'Customer Name': customerName,
          'Email Address': email || 'Not provided',
          'Mobile Number': phone || 'Not provided',
          'Company Name': company || 'Individual',
          'City': city || 'Not specified',
          'Enquiry Type': detectedType,
          'Product / Service': productName,
          'Subject': newEnquiry.subject,
          'Message': newEnquiry.message,
          'Submitted From': sourcePage,
          'Date & Time': `${dateStr} at ${timeStr}`,
          'Enquiry ID': enquiryNumber,
          '_subject': `New Customer Enquiry – ${productName} – Leniva 3D`,
          '_cc': 'viju@leniva.com',
          '_replyto': email || undefined,
          '_template': 'table',
          '_captcha': 'false',
        }),
      })
      if (relayRes.ok) {
        const relayJson = await relayRes.json().catch(() => null)
        if (relayJson && (relayJson.success === 'true' || relayJson.success === true)) {
          newEnquiry.email_notification_status = 'sent'
          newEnquiry.email_sent_at = new Date().toISOString()
          newEnquiry.email_message_id = `relay-${Date.now()}`
          newEnquiry.email_error = null
          const refreshed = getStoredEnquiries()
          const match = refreshed.find(e => e.id === uniqueId)
          if (match) {
            match.email_notification_status = 'sent'
            match.email_sent_at = newEnquiry.email_sent_at
            match.email_message_id = newEnquiry.email_message_id
            match.email_error = null
            saveStoredEnquiries(refreshed)
            dispatchAllCmsUpdatedEvents()
            pushCmsStateToCloud({ isEnquirySubmission: true }).catch(() => null)
          }
        }
      }
    } catch {}
  }

  // Trigger cloud sync to propagate enquiry across all admin browsers
  // (POST /api/enquiries already persists to enquiries, quote_requests, and contact_messages tables)
  pushCmsStateToCloud({ isEnquirySubmission: true }).catch(() => false)

  const mailtoSubject = encodeURIComponent(`New Customer Enquiry – ${productName} – Leniva 3D`)
  const mailtoBody = encodeURIComponent(`LENIVA 3D – WEBSITE ENQUIRY

Customer Name: ${customerName}
Email Address: ${email}
Mobile Number: ${phone}
Company Name: ${company}
City: ${city}

Enquiry Type: ${detectedType}
Product / Service: ${productName}
Subject: ${newEnquiry.subject}
Message: ${newEnquiry.message}

Submitted From: ${sourcePage}
Date & Time: ${dateStr} at ${timeStr}
Enquiry ID: ${enquiryNumber}`)

  const mailtoUrl = `mailto:viju@leniva3d.com?subject=${mailtoSubject}&body=${mailtoBody}`

  return {
    success: true,
    message: 'Thank you for contacting Leniva 3D. Your enquiry has been submitted successfully. Our team will get back to you shortly.',
    enquiry: newEnquiry,
    mailtoUrl,
  }
}

export async function recordCustomerEnquiry(payload: {
  fullName: string
  email: string
  phone?: string
  company?: string
  productOrService?: string
  quantity?: string
  application?: string
  timeline?: string
  subject?: string
  message?: string
  source?: string
  enquiryType?: 'quote' | 'demo' | 'consultation' | 'trial' | 'contact' | 'brochure'
}): Promise<boolean> {
  if (typeof window === 'undefined') return false
  const res = await submitCentralizedEnquiry(payload)
  return res.success
}

let lastCloudCheckTs = 0
let lastConfirmedServerUpdatedAt = 0
let activePullPromise: Promise<boolean> | null = null

async function fetchCloudCandidates(): Promise<
  Array<{
    updatedAt: number
    unchanged?: boolean
    bytebinKey?: string | null
    keys?: Record<string, string | null>
    inlineKeys?: Record<string, string | null>
  }>
> {
  const candidates: Array<{
    updatedAt: number
    unchanged?: boolean
    bytebinKey?: string | null
    keys?: Record<string, string | null>
    inlineKeys?: Record<string, string | null>
  }> = []

  const sinceQuery = lastConfirmedServerUpdatedAt > 0 ? `?since=${lastConfirmedServerUpdatedAt}` : ''
  try {
    const res = await fetch(`/api/cms${sinceQuery}`, {
      headers: { Accept: 'application/json', 'Cache-Control': 'no-cache, no-store' },
      signal: AbortSignal.timeout(12000),
    })
    const ct = res.headers.get('content-type') || ''
    if (res.ok && ct.includes('application/json')) {
      const json = await res.json()
      if (json && json.unchanged) {
        return [{ updatedAt: json.updatedAt || lastConfirmedServerUpdatedAt, unchanged: true }]
      }
      if (json && typeof json.updatedAt === 'number' && json.keys && Object.keys(json.keys).length > 0) {
        lastConfirmedServerUpdatedAt = json.updatedAt
        candidates.push(json)
        return candidates
      }
    }
  } catch {
    // PostgreSQL-only mode: no external Gist fallback
  }

  return candidates
}

export async function pullCmsStateFromCloud(forceApply = false): Promise<boolean> {
  if (typeof window === 'undefined') return false
  if (activePullPromise) return activePullPromise

  const now = Date.now()
  if (!forceApply && now - lastCloudCheckTs < 1500) {
    return false
  }
  lastCloudCheckTs = now

  const runPull = async (): Promise<boolean> => {
    if (activePushPromise) {
      await activePushPromise.catch(() => false)
    }

    try {
      const candidates = await fetchCloudCandidates()
      if (candidates.length === 1 && candidates[0].unchanged) {
        return false
      }
      const validCandidates = candidates.filter(c => c && typeof c.updatedAt === 'number' && c.updatedAt > 0)

    if (validCandidates.length === 0) {
      // Cloud has not been seeded yet — if this browser has real admin customizations, seed the cloud!
      const localSnap = collectLocalCmsSnapshot()
      if (localSnap.hasAdminCustomizations) {
        await pushCmsStateToCloud()
      }
      return false
    }

    validCandidates.sort((a, b) => b.updatedAt - a.updatedAt)
    const winner = validCandidates[0]

    const resolvedKeys: Record<string, string | null> = {
      ...(winner.keys || {}),
    }

    const cleanCloudKeys: Record<string, string> = {}
    for (const [k, v] of Object.entries(resolvedKeys)) {
      if (typeof v === 'string' && v.length > 0 && v !== '__RESET__') {
        cleanCloudKeys[k] = v
      }
    }
    lastKnownCloudKeys = { ...cleanCloudKeys }

    // Check if this admin browser has newer or unsynced local edits that have not landed in cloud yet
    // Public visitor browsers (!isOnAdminRoute()) must ALWAYS accept server updates.
    const localUpdatedAt = Number(rawGetItem(UPDATED_AT_KEY) || 0)
    const dirtyTs = Number(rawGetItem('leniva_cms_dirty_ts_v1') || 0)
    const localIsNewer =
      !forceApply &&
      isOnAdminRoute() &&
      ((dirtyTs > 0 && dirtyTs > winner.updatedAt) || (localUpdatedAt > 0 && localUpdatedAt > winner.updatedAt))

    const safeSetRemoteItem = (key: string, value: string): boolean => {
      try {
        rawSetItem(key, value)
        return true
      } catch {
        try {
          rawRemoveItem('leniva_cad_visual_revisions_v1')
          rawRemoveItem('leniva_cad_visual_drafts_v1')
        } catch {}
        try {
          rawSetItem(key, value)
          return true
        } catch (err) {
          console.warn(`Skipped oversized remote CMS key "${key}" due to localStorage quota:`, err)
          return false
        }
      }
    }

    let hasUnpushedLocalKeys = localIsNewer
    if (!hasUnpushedLocalKeys && rawGetItem('leniva_admin_auth') === 'true') {
      for (const k of ADMIN_CONTENT_CHECK_KEYS) {
        const localVal = rawGetItem(k)
        if (localVal && !cleanCloudKeys[k]) {
          hasUnpushedLocalKeys = true
          break
        }
      }
    }

    let changedAnyKey = false
    isApplyingRemoteSync = true
    try {
      for (const k of SYNCED_CMS_KEYS) {
        if (k in cleanCloudKeys) {
          const remoteVal = cleanCloudKeys[k]
          const localVal = rawGetItem(k)

          if (k === 'leniva_admin_quotes') {
            try {
              const localArr = localVal ? JSON.parse(localVal) : []
              const remoteArr = remoteVal ? JSON.parse(remoteVal) : []
              if (Array.isArray(localArr) && Array.isArray(remoteArr)) {
                const mapById = new Map<string, any>()
                for (const item of localArr) {
                  if (item && (item.id != null || item.enquiry_number)) {
                    mapById.set(String(item.enquiry_number || item.id), item)
                  }
                }
                for (const item of remoteArr) {
                  if (item && (item.id != null || item.enquiry_number)) {
                    const key = String(item.enquiry_number || item.id)
                    const existing = mapById.get(key)
                    mapById.set(key, existing ? { ...existing, ...item } : item)
                  }
                }
                const mergedArr = Array.from(mapById.values()).sort((a, b) => {
                  const tsA = new Date(a.created_at || 0).getTime() || Number(a.id || 0)
                  const tsB = new Date(b.created_at || 0).getTime() || Number(b.id || 0)
                  return tsB - tsA
                })
                const mergedStr = JSON.stringify(mergedArr)
                if (localVal !== mergedStr) {
                  if (safeSetRemoteItem(k, mergedStr)) changedAnyKey = true
                }
                continue
              }
            } catch {
              // fallback
            }
          } else if (k === 'leniva_admin_contacts' || k === 'leniva_admin_enquiries') {
            try {
              const localArr = localVal ? JSON.parse(localVal) : []
              const remoteArr = remoteVal ? JSON.parse(remoteVal) : []
              if (Array.isArray(localArr) && Array.isArray(remoteArr)) {
                const mapById = new Map<string, any>()
                for (const item of localArr) {
                  if (item && (item.id != null || item.enquiry_number)) {
                    mapById.set(String(item.enquiry_number || item.id), item)
                  }
                }
                for (const item of remoteArr) {
                  if (item && (item.id != null || item.enquiry_number)) {
                    const key = String(item.enquiry_number || item.id)
                    const existing = mapById.get(key)
                    mapById.set(key, existing ? { ...existing, ...item } : item)
                  }
                }
                const mergedArr = Array.from(mapById.values()).sort((a, b) => {
                  const tsA = new Date(a.created_at || 0).getTime() || Number(a.id || 0)
                  const tsB = new Date(b.created_at || 0).getTime() || Number(b.id || 0)
                  return tsB - tsA
                })
                const mergedStr = JSON.stringify(mergedArr)
                if (localVal !== mergedStr) {
                  if (safeSetRemoteItem(k, mergedStr)) changedAnyKey = true
                }
                continue
              }
            } catch {
              // fallback
            }
          }

          if (!localIsNewer && localVal !== remoteVal) {
            if (safeSetRemoteItem(k, remoteVal)) changedAnyKey = true
          }
        }
      }
      if (!localIsNewer) {
        safeSetRemoteItem(UPDATED_AT_KEY, String(winner.updatedAt))
      }
    } finally {
      isApplyingRemoteSync = false
    }

    if (hasUnpushedLocalKeys) {
      await pushCmsStateToCloud()
    }

    if (changedAnyKey || forceApply) {
      dispatchAllCmsUpdatedEvents()
    }
    return changedAnyKey
  } catch (err) {
    console.warn('Cloud CMS pull warning:', err)
    return false
  }
  }

  activePullPromise = runPull().finally(() => {
    activePullPromise = null
  })
  return activePullPromise
}

let isInitialized = false

function runReleaseLocalStorageMigration(): void {
  const MIGRATION_KEY = 'leniva_release_migration_2026_10_22_v3'
  try {
    if (rawGetItem(MIGRATION_KEY) === '1') return

    // 1. Clean stale home page content overrides so updated hero banner 4, trusted partner text, and ARES Standard 2D slide show up
    const rawHome = rawGetItem('leniva_home_page_content_v1')
    if (rawHome) {
      try {
        const parsedHome = JSON.parse(rawHome)
        if (parsedHome && typeof parsedHome === 'object') {
          if (parsedHome.hero) {
            if (!parsedHome.hero.headlinePrefix || parsedHome.hero.headlinePrefix.includes('Authorized')) {
              parsedHome.hero.headlinePrefix = 'Your Trusted Partner in '
            }
            if (Array.isArray(parsedHome.hero.slides)) {
              parsedHome.hero.slides = parsedHome.hero.slides.map((s: any) => {
                const isDataImg = typeof s?.image === 'string' && (s.image.startsWith('data:') || s.image.startsWith('blob:'))
                const isCustomLocal = typeof s?.image === 'string' && s.image.startsWith('/images/')
                const isExternal = typeof s?.image === 'string' && (s.image.startsWith('http://') || s.image.startsWith('https://')) && !s.image.includes('localhost')
                const isStaleHash = typeof s?.image === 'string' && (s.image.includes('/assets/hero-banner-') || s.image.includes('/src/assets/hero/'))
                
                // If it's a stale bundle hash or invalid path, clean it so the fresh imported asset is loaded
                if (isStaleHash || (!isDataImg && !isCustomLocal && !isExternal)) {
                  const { image, ...rest } = s || {}
                  return rest
                }
                return s
              })
            }
          }
          if (parsedHome.cadSoftware?.ares && Array.isArray(parsedHome.cadSoftware.ares.slides)) {
            const has2d = parsedHome.cadSoftware.ares.slides.some(
              (sl: any) =>
                sl?.src === '/images/ares-standard/designed-for-2d-drawing-workflows.jpg' ||
                sl?.src === '/images/software/ares-standard.jpg'
            )
            if (!has2d) {
              parsedHome.cadSoftware.ares.slides = [
                { src: '/images/ares-standard/designed-for-2d-drawing-workflows.jpg', name: 'ARES Standard' },
                { src: '/images/software/ares-standard.jpg', name: 'ARES Standard 2D CAD' },
                ...parsedHome.cadSoftware.ares.slides,
              ]
            }
          }
          rawSetItem('leniva_home_page_content_v1', JSON.stringify(parsedHome))
        }
      } catch {
        rawRemoveItem('leniva_home_page_content_v1')
      }
    }

    // 2. Clean stale about page content overrides
    const rawAbout = rawGetItem('leniva_about_page_content_v1')
    if (rawAbout) {
      try {
        const parsedAbout = JSON.parse(rawAbout)
        if (parsedAbout && typeof parsedAbout === 'object') {
          if (parsedAbout.hero) {
            parsedAbout.hero.quoteSubject = 'Schedule Engineering Consultation'
          }
          if (parsedAbout.heritage?.stat2Title && /hq|headquarters/i.test(parsedAbout.heritage.stat2Title)) {
            parsedAbout.heritage.stat2Title = 'Bengaluru Office'
          }
          if (parsedAbout.portfolio?.scannerCard) {
            parsedAbout.portfolio.scannerCard.linkUrl = '/products/3d-scanners'
          }
          if (parsedAbout.portfolio?.printerCard) {
            parsedAbout.portfolio.printerCard.linkUrl = '/products'
          }
          rawSetItem('leniva_about_page_content_v1', JSON.stringify(parsedAbout))
        }
      } catch {
        rawRemoveItem('leniva_about_page_content_v1')
      }
    }

    // 3. Clean stale site settings (only if workingHours is missing)
    const rawSettings = rawGetItem('leniva_site_settings')
    if (rawSettings) {
      try {
        const parsedSettings = JSON.parse(rawSettings)
        if (parsedSettings && typeof parsedSettings === 'object' && !parsedSettings.workingHours) {
          parsedSettings.workingHours = 'Monday – Friday: 9:30 AM – 6:00 PM IST | Saturday: 9:30 AM – 1:30 PM IST'
          rawSetItem('leniva_site_settings', JSON.stringify(parsedSettings))
        }
      } catch {
        rawRemoveItem('leniva_site_settings')
      }
    }

    // 4. Clean stale blog post images with old Vite bundle hashes or missing paths
    const rawBlogs = rawGetItem('leniva_admin_blogs_catalog')
    if (rawBlogs) {
      try {
        const parsedBlogs = JSON.parse(rawBlogs)
        if (Array.isArray(parsedBlogs) && parsedBlogs.length > 0) {
          const publicBlogImages: Record<string, string> = {
            'blog-1': '/images/blogs/blog-reverse-engineering.jpg',
            'blog-2': '/images/blogs/blog-fdm-lcd-dlp.jpg',
            'blog-3': '/images/blogs/blog-3d-scanning-inspection.jpg',
            'blog-4': '/images/blogs/blog-cad-additive-manufacturing.jpg',
            'blog-5': '/images/blogs/blog-industrial-3d-printing.jpg',
          }
          let modified = false
          parsedBlogs.forEach((b: any) => {
            const isStale = typeof b?.image === 'string' && (b.image.includes('/assets/blog-') || b.image.includes('/src/assets/blogs/'))
            if (isStale || !b?.image) {
              b.image = publicBlogImages[b.id] || publicBlogImages[b.slug] || '/images/blogs/blog-reverse-engineering.jpg'
              modified = true
            }
          })
          if (modified) {
            rawSetItem('leniva_admin_blogs_catalog', JSON.stringify(parsedBlogs))
          }
        }
      } catch {
        rawRemoveItem('leniva_admin_blogs_catalog')
      }
    }

    rawSetItem(MIGRATION_KEY, '1')
    dispatchAllCmsUpdatedEvents()
  } catch (e) {
    console.warn('Migration warning:', e)
  }
}

function installGlobalEnquiryFormListener(): void {
  if (typeof window === 'undefined') return
  window.addEventListener(
    'submit',
    (e: Event) => {
      try {
        if (isOnAdminRoute()) return
        const form = e.target as HTMLFormElement | null
        if (!form || form.tagName !== 'FORM') return
        if (form.hasAttribute('data-leniva-handled') || (form as any).__leniva_handled) return

        const elements = Array.from(
          form.querySelectorAll('input, select, textarea')
        ) as Array<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
        if (elements.length < 2) return

        let fullName = ''
        let email = ''
        let phone = ''
        let company = ''
        let city = ''
        let productOrService = ''
        let quantity = ''
        let application = ''
        let message = ''

        for (const el of elements) {
          if (el instanceof HTMLInputElement && (el.type === 'submit' || el.type === 'button' || el.type === 'checkbox' || el.type === 'radio' || el.type === 'file')) {
            continue
          }
          const val = (el.value || '').trim()
          if (!val) continue

          const labelEl = el.closest('div')?.querySelector('label')
          const descriptor = `${el.name || ''} ${el.id || ''} ${el.getAttribute('placeholder') || ''} ${labelEl?.textContent || ''}`.toLowerCase()

          if (!email && ((el instanceof HTMLInputElement && el.type === 'email') || descriptor.includes('email') || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val))) {
            email = val
          } else if (!phone && ((el instanceof HTMLInputElement && el.type === 'tel') || /phone|mobile|whatsapp|contact\s*no|number/.test(descriptor))) {
            phone = val
          } else if (!fullName && /name|person|applicant/.test(descriptor) && !/company|product|business|firm/.test(descriptor)) {
            fullName = val
          } else if (!company && /company|organization|organisation|institution|firm|studio|business/.test(descriptor)) {
            company = val
          } else if (!city && /city|town|location|district|state/.test(descriptor)) {
            city = val
          } else if (el.tagName === 'TEXTAREA' || /message|requirement|detail|note|comment|cover/.test(descriptor)) {
            if (!message) message = val
          } else if (!quantity && /quantity|qty|license|seat|unit/.test(descriptor)) {
            quantity = val
          } else if (!productOrService && /product|service|plan|model|position|role|subject|interest|category/.test(descriptor)) {
            productOrService = val
          } else if (!application && /application|industry|timeline|area|preference|host|country/.test(descriptor)) {
            application = val
          }
        }

        // Ignore forms that don't have at least an email or phone (e.g., search bars or review forms)
        if (!email && !phone) return

        const pageTitle = (typeof document !== 'undefined' ? document.title.split('|')[0].split('–')[0].trim() : '') || 'Website Enquiry'
        submitCentralizedEnquiry({
          fullName: fullName || 'Website Visitor',
          email,
          phone,
          company,
          city,
          productOrService: productOrService || pageTitle,
          quantity: quantity || '1',
          application: application || 'Immediate',
          message,
          source_page: pageTitle,
          source_url: typeof window !== 'undefined' ? window.location.href : '',
        }).catch(() => false)
      } catch {
        // ignore
      }
    },
    true
  )
}

export async function initCloudCmsSync(options?: { timeoutMs?: number }): Promise<void> {
  if (typeof window === 'undefined') return
  installStorageInterceptor()
  runReleaseLocalStorageMigration()

  if (isInitialized) return
  isInitialized = true
  installGlobalEnquiryFormListener()

  const timeoutMs = options?.timeoutMs ?? 1200

  await Promise.race([
    pullCmsStateFromCloud(),
    new Promise<void>(resolve => setTimeout(resolve, timeoutMs)),
  ])

  window.addEventListener('focus', () => {
    pullCmsStateFromCloud().catch(() => false)
  })

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      pullCmsStateFromCloud().catch(() => false)
    }
  })

  setInterval(() => {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      pullCmsStateFromCloud().catch(() => false)
    }
  }, 30000)
}

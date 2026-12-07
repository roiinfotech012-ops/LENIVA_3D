import fs from 'fs'
import os from 'os'
import path from 'path'
import pg from 'pg'
const { Pool } = pg

const LOCAL_PG_FALLBACK_FILE = path.join(os.tmpdir(), 'leniva_cms_local_cache.json')
let pgPool = null
let memoryCache = null
let pgDisabledUntil = 0

function readLocalFallback() {
  if (process.env.VERCEL) return null
  try {
    if (fs.existsSync(LOCAL_PG_FALLBACK_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(LOCAL_PG_FALLBACK_FILE, 'utf8'))
      if (parsed && typeof parsed.updatedAt === 'number') return parsed
    }
  } catch {}
  return null
}

function writeLocalFallback(state) {
  memoryCache = state
  if (process.env.VERCEL) return
  try {
    fs.writeFileSync(LOCAL_PG_FALLBACK_FILE, JSON.stringify(state), 'utf8')
  } catch {}
}

function getPgPool() {
  if (Date.now() < pgDisabledUntil) return null
  if (!pgPool) {
    const dbUrl = process.env.DATABASE_URL || ''
    const isRemoteDb = Boolean(dbUrl) && !dbUrl.includes('127.0.0.1') && !dbUrl.includes('localhost')
    const sslConfig =
      process.env.PGSSL === 'true' || (isRemoteDb && process.env.PGSSL !== 'false')
        ? { rejectUnauthorized: false }
        : false
    const timeoutMs = isRemoteDb || process.env.VERCEL ? 10000 : 1200
    pgPool = dbUrl && (!process.env.PGHOST || process.env.PGHOST === '127.0.0.1')
      ? new Pool({
          connectionString: dbUrl,
          ssl: sslConfig,
          connectionTimeoutMillis: timeoutMs,
        })
      : new Pool({
          host: process.env.PGHOST || '127.0.0.1',
          port: Number(process.env.PGPORT) || 5432,
          user: process.env.PGUSER || 'leniv698',
          password: process.env.PGPASSWORD || 'hhvu1A8IrRupKLdfEDhnsx9LQ',
          database: process.env.PGDATABASE || 'leniv698',
          ssl: sslConfig,
          connectionTimeoutMillis: timeoutMs,
        })
    pgPool.on('error', () => {})
  }
  return pgPool
}

async function ensureSiteSettingsTable(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS site_settings (
      key VARCHAR(100) PRIMARY KEY,
      value JSONB NOT NULL,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `)
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')

  if (req.method === 'OPTIONS') {
    return res.status(200).end()
  }

  const pool = getPgPool()

  if (req.method === 'GET') {
    try {
      if (!pool) throw new Error('PostgreSQL circuit-broken')
      await ensureSiteSettingsTable(pool)
      const sinceParam = Number(
        (req.query && req.query.since) ||
          new URL(req.url || '/', 'http://localhost').searchParams.get('since') ||
          '0'
      )
      const pgRes = await pool.query('SELECT key, value, updated_at FROM site_settings')
      const keys = {}
      let maxUpdatedAt = 0
      for (const row of pgRes.rows || []) {
        const val = typeof row.value === 'string' ? row.value : JSON.stringify(row.value)
        keys[row.key] = val
        const ts = new Date(row.updated_at).getTime()
        if (ts > maxUpdatedAt) maxUpdatedAt = ts
      }

      if (sinceParam > 0 && maxUpdatedAt > 0 && maxUpdatedAt <= sinceParam) {
        return res.status(200).json({
          success: true,
          unchanged: true,
          source: 'PostgreSQL Database',
          updatedAt: maxUpdatedAt,
        })
      }

      return res.status(200).json({
        success: true,
        source: 'PostgreSQL Database',
        updatedAt: maxUpdatedAt || 0,
        keys,
      })
    } catch (err) {
      if (!process.env.VERCEL) {
        pgDisabledUntil = Date.now() + 5000
      }
      // On localhost when local PostgreSQL credentials are not configured, use local server store so cross-browser sync still works
      if (!process.env.VERCEL) {
        const fallback = memoryCache || readLocalFallback() || { updatedAt: 0, keys: {} }
        const sinceParam = Number(
          (req.query && req.query.since) ||
            new URL(req.url || '/', 'http://localhost').searchParams.get('since') ||
            '0'
        )
        if (sinceParam > 0 && (fallback.updatedAt || 0) > 0 && fallback.updatedAt <= sinceParam) {
          return res.status(200).json({
            success: true,
            unchanged: true,
            source: 'Local Server Fallback (PostgreSQL offline)',
            updatedAt: fallback.updatedAt,
          })
        }
        return res.status(200).json({
          success: true,
          source: 'Local Server Fallback (PostgreSQL offline)',
          updatedAt: fallback.updatedAt || 0,
          keys: fallback.keys || {},
        })
      }
      return res.status(503).json({
        success: false,
        source: 'PostgreSQL Database',
        updatedAt: 0,
        keys: {},
        error: err?.message || 'PostgreSQL connection failed',
      })
    }
  }

  if (req.method === 'POST' || req.method === 'PUT') {
    try {
      if (!pool) throw new Error('PostgreSQL circuit-broken')
      await ensureSiteSettingsTable(pool)
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}
      const updatedAt = Number(body.updatedAt) || Date.now()
      const incomingKeys = body.keys && typeof body.keys === 'object' ? body.keys : {}

      const existingRes = await pool.query('SELECT key, value FROM site_settings')
      const mergedKeys = {}
      for (const row of existingRes.rows || []) {
        mergedKeys[row.key] = typeof row.value === 'string' ? row.value : JSON.stringify(row.value)
      }

      for (const [k, v] of Object.entries(incomingKeys)) {
        if (v === '__RESET__') {
          await pool.query('DELETE FROM site_settings WHERE key = $1', [k])
          delete mergedKeys[k]
        } else if (typeof v === 'string' && v.length > 0) {
          let finalVal = v
          if (
            body.isEnquirySubmission &&
            (k === 'leniva_admin_quotes' || k === 'leniva_admin_contacts' || k === 'leniva_admin_enquiries') &&
            mergedKeys[k]
          ) {
            try {
              const existingArr = JSON.parse(mergedKeys[k])
              const incomingArr = JSON.parse(v)
              if (Array.isArray(existingArr) && Array.isArray(incomingArr)) {
                const mapById = new Map()
                for (const item of existingArr) {
                  if (item && item.id != null) mapById.set(String(item.id), item)
                }
                for (const item of incomingArr) {
                  if (item && item.id != null) mapById.set(String(item.id), item)
                }
                const combined = Array.from(mapById.values()).sort(
                  (a, b) => Number(b.id || 0) - Number(a.id || 0)
                )
                finalVal = JSON.stringify(combined)
              }
            } catch {
              // fallback to direct assignment
            }
          }
          mergedKeys[k] = finalVal

          let jsonVal = finalVal
          try {
            jsonVal = JSON.parse(finalVal)
          } catch {
            jsonVal = finalVal
          }
          await pool.query(
            `INSERT INTO site_settings (key, value, updated_at)
             VALUES ($1, $2::jsonb, CURRENT_TIMESTAMP)
             ON CONFLICT (key) DO UPDATE
             SET value = EXCLUDED.value, updated_at = CURRENT_TIMESTAMP;`,
            [k, JSON.stringify(jsonVal)]
          )
        }
      }

      return res.status(200).json({
        success: true,
        pgSaved: true,
        source: 'PostgreSQL Database',
        updatedAt,
        keys: mergedKeys,
      })
    } catch (err) {
      if (!process.env.VERCEL) {
        pgDisabledUntil = Date.now() + 5000
      }
      if (!process.env.VERCEL) {
        try {
          const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}
          const updatedAt = Number(body.updatedAt) || Date.now()
          const incomingKeys = body.keys && typeof body.keys === 'object' ? body.keys : {}
          const existing = memoryCache || readLocalFallback() || { updatedAt: 0, keys: {} }
          const mergedKeys = { ...(existing.keys || {}) }
          for (const [k, v] of Object.entries(incomingKeys)) {
            if (v === '__RESET__') delete mergedKeys[k]
            else if (typeof v === 'string' && v.length > 0) mergedKeys[k] = v
          }
          const newState = { updatedAt, keys: mergedKeys }
          writeLocalFallback(newState)
          return res.status(200).json({
            success: true,
            pgSaved: false,
            source: 'Local Server Fallback (PostgreSQL offline)',
            updatedAt,
            keys: mergedKeys,
          })
        } catch {}
      }
      return res.status(503).json({
        success: false,
        pgSaved: false,
        source: 'PostgreSQL Database',
        error: err?.message || 'Failed to save CMS state to PostgreSQL',
      })
    }
  }

  return res.status(405).json({ error: 'Method not allowed' })
}

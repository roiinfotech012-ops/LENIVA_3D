import pg from 'pg'

const { Pool } = pg
let pgPool = null

function getPgPool() {
  if (!pgPool) {
    try {
      const dbUrl = process.env.DATABASE_URL || ''
      const isRemoteDb = Boolean(dbUrl) && !dbUrl.includes('127.0.0.1') && !dbUrl.includes('localhost')
      const sslConfig =
        process.env.PGSSL === 'true' || (isRemoteDb && process.env.PGSSL !== 'false')
          ? { rejectUnauthorized: false }
          : false

      pgPool = dbUrl && (!process.env.PGHOST || process.env.PGHOST === '127.0.0.1')
        ? new Pool({
            connectionString: dbUrl,
            ssl: sslConfig,
            connectionTimeoutMillis: isRemoteDb || process.env.VERCEL ? 4000 : 1200,
          })
        : new Pool({
            host: process.env.PGHOST || '127.0.0.1',
            port: Number(process.env.PGPORT) || 5432,
            user: process.env.PGUSER || 'leniv698',
            password: process.env.PGPASSWORD || 'hhvu1A8IrRupKLdfEDhnsx9LQ',
            database: process.env.PGDATABASE || 'leniv698',
            ssl: sslConfig,
            connectionTimeoutMillis: process.env.VERCEL ? 4000 : 1200,
          })
      pgPool.on('error', () => {})
    } catch {
      pgPool = null
    }
  }
  return pgPool
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate')

  if (req.method === 'OPTIONS') return res.status(200).end()

  const pool = getPgPool()
  if (!pool) return res.status(200).json({})

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS site_settings (
        key VARCHAR(100) PRIMARY KEY,
        value JSONB NOT NULL,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `)

    if (req.method === 'GET') {
      const result = await pool.query('SELECT key, value FROM site_settings')
      const map = {}
      for (const row of result.rows || []) {
        map[row.key] = row.value
      }
      if (map.leniva_site_settings && typeof map.leniva_site_settings === 'object') {
        map.general_info = map.leniva_site_settings
      }
      return res.status(200).json(map)
    }

    if (req.method === 'POST') {
      const { key, value } = req.body || {}
      if (!key || value === undefined) {
        return res.status(400).json({ error: 'Key and value required' })
      }
      const result = await pool.query(
        `INSERT INTO site_settings (key, value, updated_at)
         VALUES ($1, $2, CURRENT_TIMESTAMP)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = CURRENT_TIMESTAMP
         RETURNING *;`,
        [key, typeof value === 'object' ? JSON.stringify(value) : value]
      )
      return res.status(200).json(result.rows[0] || { ok: true })
    }

    return res.status(405).json({ error: 'Method not allowed' })
  } catch {
    return res.status(200).json({})
  }
}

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
            connectionTimeoutMillis: isRemoteDb || process.env.VERCEL ? 10000 : 1200,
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
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate')

  if (req.method === 'OPTIONS') return res.status(200).end()
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' })

  const pool = getPgPool()
  if (!pool) {
    return res.status(503).json({ ok: false, error: 'Database storage unavailable' })
  }

  try {
    const body = req.body || {}
    const bucket = body.bucket || 'media'
    const originalName = body.filename || body.name || 'upload.bin'
    const mimeType = body.contentType || 'application/octet-stream'
    let b64 = body.dataBase64 || body.fileBase64 || ''
    if (typeof b64 !== 'string' || !b64.trim()) {
      return res.status(400).json({ ok: false, error: 'No file data provided' })
    }
    if (b64.includes(',')) {
      b64 = b64.split(',')[1]
    }
    const buffer = Buffer.from(b64, 'base64')
    if (!buffer || buffer.length === 0) {
      return res.status(400).json({ ok: false, error: 'Empty file buffer' })
    }

    const safeName = `${Date.now()}-${String(originalName).replace(/[^a-zA-Z0-9.-]/g, '_')}`
    const sizeBytes = buffer.length
    const cleanBase64 = buffer.toString('base64')
    const publicUrl = `/api/media?fileName=${encodeURIComponent(safeName)}`

    await pool.query(`
      CREATE TABLE IF NOT EXISTS storage_files (
        id SERIAL PRIMARY KEY,
        bucket VARCHAR(100) NOT NULL DEFAULT 'media',
        file_name VARCHAR(255) NOT NULL,
        mime_type VARCHAR(150) NOT NULL,
        size_bytes INTEGER NOT NULL DEFAULT 0,
        data_base64 TEXT NOT NULL,
        public_url TEXT NOT NULL,
        description TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `)

    const result = await pool.query(
      `INSERT INTO storage_files (bucket, file_name, mime_type, size_bytes, data_base64, public_url, description)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, bucket, file_name, mime_type, size_bytes, public_url, created_at;`,
      [bucket, safeName, mimeType, sizeBytes, cleanBase64, publicUrl, body.description || originalName]
    )

    return res.status(201).json({
      ok: true,
      success: true,
      file: result.rows[0],
      url: publicUrl,
      fileName: safeName,
      fileSize: sizeBytes,
    })
  } catch (err) {
    return res.status(503).json({
      ok: false,
      success: false,
      error: err?.message || 'Database storage unavailable',
    })
  }
}

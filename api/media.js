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
  if (req.method === 'OPTIONS') return res.status(200).end()
  if (req.method !== 'GET') return res.status(405).send('Method not allowed')

  const pool = getPgPool()
  if (!pool) return res.status(503).send('Database unavailable')

  try {
    const reqUrl = new URL(req.url || '/', 'http://localhost')
    const fileName = req.query?.fileName || reqUrl.searchParams.get('fileName')
    const id = req.query?.id || reqUrl.searchParams.get('id')

    if (!fileName && !id) {
      return res.status(400).send('fileName or id parameter is required')
    }

    const result = fileName
      ? await pool.query(
          'SELECT file_name, mime_type, data_base64 FROM storage_files WHERE file_name = $1 ORDER BY id DESC LIMIT 1',
          [fileName]
        )
      : await pool.query(
          'SELECT file_name, mime_type, data_base64 FROM storage_files WHERE id = $1 LIMIT 1',
          [Number(id)]
        )

    if (!result.rows || result.rows.length === 0) {
      return res.status(404).send('Media file not found')
    }

    const { file_name, mime_type, data_base64 } = result.rows[0]
    const buffer = Buffer.from(data_base64, 'base64')
    res.setHeader('Content-Type', mime_type || 'application/octet-stream')
    res.setHeader('Content-Disposition', `inline; filename="${file_name || 'asset'}"`)
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
    return res.status(200).send(buffer)
  } catch (err) {
    return res.status(500).send('Error retrieving media: ' + (err?.message || 'Unknown error'))
  }
}

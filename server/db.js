import pg from 'pg'
import dotenv from 'dotenv'

dotenv.config()

const { Pool } = pg

const sslConfig =
  process.env.PGSSL === 'true'
    ? { rejectUnauthorized: false }
    : false

export const pool = process.env.DATABASE_URL && (!process.env.PGHOST || process.env.PGHOST === '127.0.0.1')
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: sslConfig,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    })
  : new Pool({
      host: process.env.PGHOST || '127.0.0.1',
      port: Number(process.env.PGPORT) || 5432,
      user: process.env.PGUSER || 'leniv698',
      password: process.env.PGPASSWORD || 'hhvu1A8IrRupKLdfEDhnsx9LQ',
      database: process.env.PGDATABASE || 'leniv698',
      ssl: sslConfig,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    })

pool.on('error', (err) => {
  console.error('Unexpected error on idle PostgreSQL client:', err)
})

export default pool

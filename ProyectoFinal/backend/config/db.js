const { Pool } = require('pg');
require('dotenv').config();

const hasDatabaseUrl = Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim() !== '');
const isSupabaseUrl = hasDatabaseUrl && process.env.DATABASE_URL.includes('supabase');

const useSSL =
    process.env.DB_SSL === 'true' ||
    isSupabaseUrl ||
    (hasDatabaseUrl && process.env.DB_SSL !== 'false');

const poolConfig = hasDatabaseUrl
    ? {
          connectionString: process.env.DATABASE_URL.trim(),
          ssl: useSSL ? { rejectUnauthorized: false } : false,
          max: 10,
          idleTimeoutMillis: 30000,
          connectionTimeoutMillis: 10000
      }
    : {
          user: process.env.DB_USER || 'postgres',
          host: process.env.DB_HOST || 'localhost',
          database: process.env.DB_NAME || 'aula_virtual',
          password: process.env.DB_PASSWORD || 'postgres123',
          port: Number(process.env.DB_PORT) || 5432,
          ssl: useSSL ? { rejectUnauthorized: false } : false,
          max: 10,
          idleTimeoutMillis: 30000,
          connectionTimeoutMillis: 10000
      };

const pool = new Pool(poolConfig);

pool.on('error', (err) => {
    console.error('[PostgreSQL Pool Error]:', err.message);
});

module.exports = {
    pool,
    query: (text, params) => pool.query(text, params)
};

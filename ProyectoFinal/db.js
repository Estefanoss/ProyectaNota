const { Pool } = require('pg');
require('dotenv').config();

// Configuración híbrida compatible con:
// 1. Entorno Local (localhost sin SSL)
// 2. Entorno Docker Compose (host 'db' en red interna sin SSL)
// 3. Entorno Nube PaaS Render / Supabase (DATABASE_URL con SSL activo - Lab 09)
const useSSL =
    process.env.DB_SSL === 'true' ||
    (Boolean(process.env.DATABASE_URL) && process.env.DB_SSL !== 'false');

const poolConfig = process.env.DATABASE_URL
    ? {
        connectionString: process.env.DATABASE_URL,
        ssl: useSSL ? { rejectUnauthorized: false } : false
    }
    : {
        user: process.env.DB_USER || 'postgres',
        host: process.env.DB_HOST || 'localhost',
        database: process.env.DB_NAME || 'gestion_academica',
        password: process.env.DB_PASSWORD || 'postgres123',
        port: Number(process.env.DB_PORT) || 5432,
        ssl: useSSL ? { rejectUnauthorized: false } : false
    };

const pool = new Pool(poolConfig);

module.exports = {
    pool,
    query: (text, params) => pool.query(text, params)
};

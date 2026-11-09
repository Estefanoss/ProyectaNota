const { Pool } = require('pg');
require('dotenv').config();

// Configuración compatible con entorno loca, docker y paas render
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

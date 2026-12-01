require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const db = require('./config/db');

const authRoutes = require('./routes/authRoutes');
const usuariosRoutes = require('./routes/usuariosRoutes');
const cursosRoutes = require('./routes/cursosRoutes');
const matriculasRoutes = require('./routes/matriculasRoutes');
const materialesRoutes = require('./routes/materialesRoutes');
const actividadesRoutes = require('./routes/actividadesRoutes');
const calificacionesRoutes = require('./routes/calificacionesRoutes');
const asignaturasRoutes = require('./routes/asignaturasRoutes');

const authController = require('./controllers/authController');
const { requireAuth } = require('./middleware/authMiddleware');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || 'clave_secreta_aula_virtual_2026';

if (process.env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
    session({
        name: 'aulavirtual.sid',
        secret: SESSION_SECRET,
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            sameSite: 'lax',
            secure: process.env.COOKIE_SECURE === 'true' || (process.env.NODE_ENV === 'production' && process.env.COOKIE_SECURE !== 'false'),
            maxAge: 4 * 60 * 60 * 1000
        }
    })
);

app.use('/css', express.static(path.join(__dirname, '..', 'frontend', 'css')));
app.use('/js', express.static(path.join(__dirname, '..', 'frontend', 'js')));
app.use('/uploads', requireAuth, express.static(path.join(__dirname, 'uploads')));

app.get(['/', '/index.html'], (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

app.get('/register.html', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'frontend', 'register.html'));
});

app.get('/dashboard.html', requireAuth, (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'frontend', 'dashboard.html'));
});

app.get('/curso.html', requireAuth, (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'frontend', 'curso.html'));
});

app.get('/calculadora.html', requireAuth, (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'frontend', 'calculadora.html'));
});

app.get('/api/health', async (req, res) => {
    try {
        const dbRes = await db.query('SELECT NOW() AS server_time');
        return res.status(200).json({
            status: 'ok',
            database: 'connected',
            provider: process.env.DATABASE_URL && process.env.DATABASE_URL.includes('supabase') ? 'Supabase PostgreSQL' : 'PostgreSQL',
            server_time: dbRes.rows[0].server_time
        });
    } catch (error) {
        const detail = error.message || error.code || (error.errors ? error.errors.map((e) => e.message || e.code).join(', ') : String(error));
        return res.status(500).json({
            status: 'error',
            database: 'disconnected',
            message: detail
        });
    }
});

app.use('/api/auth', authRoutes);
app.get('/api/perfil', requireAuth, authController.getProfile);
app.use('/api/usuarios', usuariosRoutes);
app.use('/api/cursos', cursosRoutes);
app.use('/api/matriculas', matriculasRoutes);
app.use('/api/materiales', materialesRoutes);
app.use('/api/actividades', actividadesRoutes);
app.use('/api/calificaciones', calificacionesRoutes);
app.use('/api/asignaturas', asignaturasRoutes);

app.use((err, req, res, next) => {
    const errDetail = err.message || err.code || (err.errors ? err.errors.map((e) => e.message || e.code).join(', ') : String(err));
    console.error('[Error del Servidor]:', errDetail);
    if (res.headersSent) return next(err);

    if (err.code === '23505') {
        return res.status(409).json({
            status: 'fail',
            message: 'Ya existe un registro con ese correo, CUI o código.'
        });
    }
    if (err.code === '23514') {
        return res.status(400).json({
            status: 'fail',
            message: 'Los datos no cumplen las reglas de validación (CUI de 8 caracteres, pesos sumando 100% y notas entre 0 y 20).'
        });
    }
    if (err.name === 'MulterError' || (err.message && err.message.includes('Tipo de archivo'))) {
        return res.status(400).json({
            status: 'fail',
            message: err.message
        });
    }
    return res.status(500).json({
        status: 'fail',
        message: 'Error interno del servidor.'
    });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Aula Virtual + ProyectaNota ejecutándose en http://localhost:${PORT}`);
});

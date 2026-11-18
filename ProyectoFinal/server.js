require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const db = require('./db');

const authRoutes = require('./routes/authRoutes');
const asignaturasRoutes = require('./routes/asignaturasRoutes');
const authController = require('./controllers/authController');
const { requireAuth } = require('./middleware/authMiddleware');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || 'clave_secreta_desarrollo_temporal_2026';

// Necesario para despliegues en Render / Railway detrás de proxy HTTPS 
if (process.env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
}

// Middlewares de parseo de cuerpo JSON y formularios
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configuración de Sesiones Seguras 
app.use(
    session({
        name: 'proyectanota.sid',
        secret: SESSION_SECRET,
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true, 
            sameSite: 'lax', 
            secure: process.env.COOKIE_SECURE === 'true' || (process.env.NODE_ENV === 'production' && process.env.DB_SSL !== 'false'), // HTTPS en nube, permite HTTP en Docker local
            maxAge: 60 * 60 * 1000 // 1 hora de duración
        }
    })
);

// Archivos estáticos del FrontEnd (CSS y JS)
app.use('/css', express.static(path.join(__dirname, 'public', 'css')));
app.use('/js', express.static(path.join(__dirname, 'public', 'js')));

// Vistas HTML controladas
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/register.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'register.html'));
});

// El Dashboard está protegido en el servidor además de en el cliente
app.get('/dashboard.html', requireAuth, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

// Endpoints de API REST
app.use('/api/auth', authRoutes);
app.get('/api/perfil', requireAuth, authController.getProfile); 
app.use('/api/asignaturas', asignaturasRoutes);

// Manejador centralizado de errores
app.use((err, req, res, next) => {
    console.error('[Error del Servidor]:', err);
    if (res.headersSent) {
        return next(err);
    }
    if (err.code === '23505') {
        return res.status(409).json({
            status: 'fail',
            message: 'El registro o correo electrónico ya existe en la base de datos.'
        });
    }
    return res.status(500).json({
        status: 'fail',
        message: 'Error interno del servidor.'
    });
});

// Inicialización del servidor
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor Full Stack ejecutándose en http://localhost:${PORT}`);
});

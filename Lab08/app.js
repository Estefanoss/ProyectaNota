require('dotenv').config();
const express = require('express');
const estudianteRoutes = require('./routes/estudianteRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir frontend
app.use(express.static('public'));

// API REST
app.use('/api/estudiantes', estudianteRoutes);

// Iniciar servidor
app.listen(PORT, () => {
    console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
});
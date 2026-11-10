-- ============================================================================
-- SCRIPT DDL: BASE DE DATOS RELACIONAL (PostgreSQL)
-- Proyecto: Calculadora de Promedio Ponderado y Proyección de Notas (6 Rubros: Teoría + Continua)
-- Curso: Introducción al Desarrollo Web (Labs 07, 08 y 09)
-- ============================================================================

-- 1. Crear la base de datos (ejecutar desde psql o pgAdmin si no existe)
-- CREATE DATABASE gestion_academica;

-- 2. Tabla de Usuarios (Lab 07 + Lab 08: Autenticación con bcryptjs)
CREATE TABLE IF NOT EXISTS usuarios (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    carrera VARCHAR(80) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 3. Tabla de Catálogo Oficial de Cursos de Ingeniería de Sistemas (Primer Año - Plan Vigente)
-- Incluye el desglose exacto de Examen Teoría y Evaluación Continua por cada una de las 3 Fases
CREATE TABLE IF NOT EXISTS catalogo_cursos (
    id SERIAL PRIMARY KEY,
    codigo VARCHAR(20) UNIQUE NOT NULL,
    ciclo VARCHAR(30) NOT NULL,
    nombre_curso VARCHAR(120) NOT NULL,
    creditos INTEGER NOT NULL CHECK (creditos >= 1 AND creditos <= 10),
    nota_minima_aprobatoria NUMERIC(4,2) NOT NULL DEFAULT 10.50,
    peso_parcial1 NUMERIC(5,2) NOT NULL CHECK (peso_parcial1 >= 0 AND peso_parcial1 <= 100),
    peso_continua1 NUMERIC(5,2) NOT NULL CHECK (peso_continua1 >= 0 AND peso_continua1 <= 100),
    peso_parcial2 NUMERIC(5,2) NOT NULL CHECK (peso_parcial2 >= 0 AND peso_parcial2 <= 100),
    peso_continua2 NUMERIC(5,2) NOT NULL CHECK (peso_continua2 >= 0 AND peso_continua2 <= 100),
    peso_final NUMERIC(5,2) NOT NULL CHECK (peso_final >= 0 AND peso_final <= 100),
    peso_continua3 NUMERIC(5,2) NOT NULL CHECK (peso_continua3 >= 0 AND peso_continua3 <= 100),
    CONSTRAINT chk_catalogo_suma_pesos CHECK (
        ROUND(peso_parcial1 + peso_continua1 + peso_parcial2 + peso_continua2 + peso_final + peso_continua3, 2) = 100.00
    )
);

-- Semillas de Asignaturas de Primer Año (Primer y Segundo Semestre) con pesos de Examen + Continua = 100%
INSERT INTO catalogo_cursos (
    codigo, ciclo, nombre_curso, creditos, nota_minima_aprobatoria,
    peso_parcial1, peso_continua1, peso_parcial2, peso_continua2, peso_final, peso_continua3
)
VALUES
    -- PRIMER SEMESTRE
    -- Álgebra Lineal (Sílabo exacto: Ex 17% + Cont 13% = 30% | Ex 17% + Cont 13% = 30% | Ex 23% + Cont 17% = 40%)
    ('2501101', 'Primer Semestre', 'Álgebra Lineal', 4, 10.50, 17.00, 13.00, 17.00, 13.00, 23.00, 17.00),
    ('2501102', 'Primer Semestre', 'Estructuras Discretas I', 4, 10.50, 18.00, 12.00, 20.00, 15.00, 20.00, 15.00),
    ('2501103', 'Primer Semestre', 'Introducción al Desarrollo de Software', 5, 10.50, 15.00, 15.00, 15.00, 15.00, 20.00, 20.00),
    ('2501104', 'Primer Semestre', 'Introducción a la Ingeniería', 3, 10.50, 20.00, 13.00, 20.00, 13.00, 20.00, 14.00),
    ('2501105', 'Primer Semestre', 'Relaciones Humanas en Empresas de Desarrollo de Software y Base Tecnológica', 2, 10.50, 15.00, 18.00, 15.00, 18.00, 15.00, 19.00),
    ('2501106', 'Primer Semestre', 'Metodología del Trabajo Académico', 2, 10.50, 15.00, 15.00, 18.00, 17.00, 18.00, 17.00),
    -- Matemática Básica (Sílabo exacto: Ex 20% + Cont 13% = 33% | Ex 20% + Cont 13% = 33% | Ex 20% + Cont 14% = 34%)
    ('2501107', 'Primer Semestre', 'Matemática Básica', 4, 10.50, 20.00, 13.00, 20.00, 13.00, 20.00, 14.00),

    -- SEGUNDO SEMESTRE
    ('2501208', 'Segundo Semestre', 'Cálculo en una Variable', 5, 10.50, 20.00, 13.00, 20.00, 13.00, 20.00, 14.00),
    ('2501209', 'Segundo Semestre', 'Estructuras Discretas II', 3, 10.50, 18.00, 12.00, 20.00, 15.00, 20.00, 15.00),
    ('2501210', 'Segundo Semestre', 'Introducción al Desarrollo Web', 4, 10.50, 15.00, 15.00, 15.00, 15.00, 20.00, 20.00),
    ('2501211', 'Segundo Semestre', 'Desarrollo de Software Orientado a Objetos', 4, 10.50, 15.00, 15.00, 15.00, 15.00, 20.00, 20.00),
    ('2501212', 'Segundo Semestre', 'Lingüística, Comprensión y Redacción Académica', 3, 10.50, 18.00, 15.00, 18.00, 15.00, 18.00, 16.00),
    ('2501213', 'Segundo Semestre', 'Realidad Nacional', 2, 10.50, 18.00, 15.00, 18.00, 15.00, 18.00, 16.00),
    ('2501214', 'Segundo Semestre', 'Taller de Narrativa Digital', 3, 10.50, 15.00, 15.00, 18.00, 17.00, 18.00, 17.00)
ON CONFLICT (codigo) DO UPDATE SET
    ciclo = EXCLUDED.ciclo,
    nombre_curso = EXCLUDED.nombre_curso,
    creditos = EXCLUDED.creditos,
    nota_minima_aprobatoria = EXCLUDED.nota_minima_aprobatoria,
    peso_parcial1 = EXCLUDED.peso_parcial1,
    peso_continua1 = EXCLUDED.peso_continua1,
    peso_parcial2 = EXCLUDED.peso_parcial2,
    peso_continua2 = EXCLUDED.peso_continua2,
    peso_final = EXCLUDED.peso_final,
    peso_continua3 = EXCLUDED.peso_continua3;

-- 4. Tabla de Asignaturas / Cursos con las 6 Evaluaciones (3 Exámenes + 3 Evaluaciones Continuas)
CREATE TABLE IF NOT EXISTS asignaturas (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    nombre_curso VARCHAR(120) NOT NULL,
    creditos INTEGER NOT NULL DEFAULT 4 CHECK (creditos >= 1 AND creditos <= 10),
    nota_minima_aprobatoria NUMERIC(4,2) NOT NULL DEFAULT 10.50 CHECK (nota_minima_aprobatoria >= 0 AND nota_minima_aprobatoria <= 20),
    -- Fase 1 (Examen Parcial 1 + Evaluación Continua 1)
    peso_parcial1 NUMERIC(5,2) NOT NULL DEFAULT 17.00 CHECK (peso_parcial1 >= 0 AND peso_parcial1 <= 100),
    nota_parcial1 NUMERIC(4,2) CHECK (nota_parcial1 IS NULL OR (nota_parcial1 >= 0 AND nota_parcial1 <= 20)),
    peso_continua1 NUMERIC(5,2) NOT NULL DEFAULT 13.00 CHECK (peso_continua1 >= 0 AND peso_continua1 <= 100),
    nota_continua1 NUMERIC(4,2) CHECK (nota_continua1 IS NULL OR (nota_continua1 >= 0 AND nota_continua1 <= 20)),
    -- Fase 2 (Examen Parcial 2 + Evaluación Continua 2)
    peso_parcial2 NUMERIC(5,2) NOT NULL DEFAULT 17.00 CHECK (peso_parcial2 >= 0 AND peso_parcial2 <= 100),
    nota_parcial2 NUMERIC(4,2) CHECK (nota_parcial2 IS NULL OR (nota_parcial2 >= 0 AND nota_parcial2 <= 20)),
    peso_continua2 NUMERIC(5,2) NOT NULL DEFAULT 13.00 CHECK (peso_continua2 >= 0 AND peso_continua2 <= 100),
    nota_continua2 NUMERIC(4,2) CHECK (nota_continua2 IS NULL OR (nota_continua2 >= 0 AND nota_continua2 <= 20)),
    -- Fase 3 (Examen Final / 3ra Eval + Evaluación Continua 3)
    peso_final NUMERIC(5,2) NOT NULL DEFAULT 23.00 CHECK (peso_final >= 0 AND peso_final <= 100),
    nota_final NUMERIC(4,2) CHECK (nota_final IS NULL OR (nota_final >= 0 AND nota_final <= 20)),
    peso_continua3 NUMERIC(5,2) NOT NULL DEFAULT 17.00 CHECK (peso_continua3 >= 0 AND peso_continua3 <= 100),
    nota_continua3 NUMERIC(4,2) CHECK (nota_continua3 IS NULL OR (nota_continua3 >= 0 AND nota_continua3 <= 20)),
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_suma_pesos CHECK (
        ROUND(peso_parcial1 + peso_continua1 + peso_parcial2 + peso_continua2 + peso_final + peso_continua3, 2) = 100.00
    )
);

-- Índices para optimizar consultas por usuario
CREATE INDEX IF NOT EXISTS idx_asignaturas_usuario_id ON asignaturas(usuario_id);

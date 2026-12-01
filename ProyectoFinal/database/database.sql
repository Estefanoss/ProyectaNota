-- 1. USUARIOS (Solo roles: docente y estudiante; CUI obligatorio de 8 caracteres)
CREATE TABLE IF NOT EXISTS usuarios (
    id SERIAL PRIMARY KEY,
    codigo_universitario CHAR(8) UNIQUE,
    nombre VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    carrera VARCHAR(80) NOT NULL DEFAULT 'Ingeniería de Sistemas',
    rol VARCHAR(20) NOT NULL DEFAULT 'estudiante' CHECK (rol IN ('docente', 'estudiante')),
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    password_hash VARCHAR(255) NOT NULL,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Migración segura si la tabla usuarios ya existía desde una versión anterior
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS codigo_universitario VARCHAR(20);
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS rol VARCHAR(20) NOT NULL DEFAULT 'estudiante';
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS activo BOOLEAN NOT NULL DEFAULT TRUE;

UPDATE usuarios
SET codigo_universitario = LPAD(id::text, 8, '0')
WHERE rol = 'estudiante' AND (codigo_universitario IS NULL OR CHAR_LENGTH(TRIM(codigo_universitario)) <> 8);

UPDATE usuarios
SET rol = 'docente'
WHERE rol NOT IN ('docente', 'estudiante');

ALTER TABLE usuarios ALTER COLUMN codigo_universitario DROP NOT NULL;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'usuarios_rol_check') THEN
        ALTER TABLE usuarios DROP CONSTRAINT usuarios_rol_check;
    END IF;
    ALTER TABLE usuarios ADD CONSTRAINT usuarios_rol_check CHECK (rol IN ('docente', 'estudiante'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'usuarios_codigo_universitario_check') THEN
        ALTER TABLE usuarios DROP CONSTRAINT usuarios_codigo_universitario_check;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_usuarios_cui_len') THEN
        ALTER TABLE usuarios DROP CONSTRAINT chk_usuarios_cui_len;
    END IF;
    ALTER TABLE usuarios ADD CONSTRAINT chk_usuarios_cui_len CHECK (
        (rol = 'docente' AND (codigo_universitario IS NULL OR CHAR_LENGTH(TRIM(codigo_universitario)) = 8))
        OR
        (rol = 'estudiante' AND codigo_universitario IS NOT NULL AND CHAR_LENGTH(TRIM(codigo_universitario)) = 8)
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 2. CATÁLOGO OFICIAL DE CURSOS 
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

-- Semillas oficiales del primer año de Ingeniería de Sistemas
INSERT INTO catalogo_cursos (
    codigo, ciclo, nombre_curso, creditos, nota_minima_aprobatoria,
    peso_parcial1, peso_continua1, peso_parcial2, peso_continua2, peso_final, peso_continua3
)
VALUES
    -- PRIMER SEMESTRE
    ('2501101', 'Primer Semestre', 'Álgebra Lineal', 4, 10.50, 17.00, 13.00, 17.00, 13.00, 23.00, 17.00),
    ('2501102', 'Primer Semestre', 'Estructuras Discretas I', 4, 10.50, 18.00, 12.00, 20.00, 15.00, 20.00, 15.00),
    ('2501103', 'Primer Semestre', 'Introducción al Desarrollo de Software', 5, 10.50, 15.00, 15.00, 15.00, 15.00, 20.00, 20.00),
    ('2501104', 'Primer Semestre', 'Introducción a la Ingeniería', 3, 10.50, 20.00, 13.00, 20.00, 13.00, 20.00, 14.00),
    ('2501105', 'Primer Semestre', 'Relaciones Humanas en Empresas de Desarrollo de Software y Base Tecnológica', 2, 10.50, 15.00, 18.00, 15.00, 18.00, 15.00, 19.00),
    ('2501106', 'Primer Semestre', 'Metodología del Trabajo Académico', 2, 10.50, 15.00, 15.00, 18.00, 17.00, 18.00, 17.00),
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

-- 3. CURSOS / SECCIONES OFICIALES DEL AULA VIRTUAL
CREATE TABLE IF NOT EXISTS cursos (
    id SERIAL PRIMARY KEY,
    catalogo_id INTEGER REFERENCES catalogo_cursos(id) ON DELETE SET NULL,
    codigo VARCHAR(30) NOT NULL,
    nombre VARCHAR(140) NOT NULL,
    periodo VARCHAR(20) NOT NULL DEFAULT '2026-B',
    grupo VARCHAR(10) NOT NULL DEFAULT 'A',
    creditos INTEGER NOT NULL DEFAULT 4 CHECK (creditos >= 1 AND creditos <= 10),
    docente_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
    descripcion TEXT NOT NULL DEFAULT '',
    nota_minima_aprobatoria NUMERIC(4,2) NOT NULL DEFAULT 10.50 CHECK (nota_minima_aprobatoria >= 1 AND nota_minima_aprobatoria <= 20),
    peso_parcial1 NUMERIC(5,2) NOT NULL DEFAULT 17.00 CHECK (peso_parcial1 >= 0 AND peso_parcial1 <= 100),
    peso_continua1 NUMERIC(5,2) NOT NULL DEFAULT 13.00 CHECK (peso_continua1 >= 0 AND peso_continua1 <= 100),
    peso_parcial2 NUMERIC(5,2) NOT NULL DEFAULT 17.00 CHECK (peso_parcial2 >= 0 AND peso_parcial2 <= 100),
    peso_continua2 NUMERIC(5,2) NOT NULL DEFAULT 13.00 CHECK (peso_continua2 >= 0 AND peso_continua2 <= 100),
    peso_final NUMERIC(5,2) NOT NULL DEFAULT 23.00 CHECK (peso_final >= 0 AND peso_final <= 100),
    peso_continua3 NUMERIC(5,2) NOT NULL DEFAULT 17.00 CHECK (peso_continua3 >= 0 AND peso_continua3 <= 100),
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_curso_codigo_periodo_grupo UNIQUE (codigo, periodo, grupo),
    CONSTRAINT chk_cursos_suma_pesos CHECK (
        ROUND(peso_parcial1 + peso_continua1 + peso_parcial2 + peso_continua2 + peso_final + peso_continua3, 2) = 100.00
    )
);

-- 4. MATRÍCULAS 
CREATE TABLE IF NOT EXISTS matriculas (
    id SERIAL PRIMARY KEY,
    estudiante_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    curso_id INTEGER NOT NULL REFERENCES cursos(id) ON DELETE CASCADE,
    estado VARCHAR(20) NOT NULL DEFAULT 'activa' CHECK (estado IN ('activa', 'retirada', 'finalizada')),
    fecha_matricula TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_matricula_estudiante_curso UNIQUE (estudiante_id, curso_id)
);

-- 5. MATERIALES DEL CURSO
CREATE TABLE IF NOT EXISTS materiales (
    id SERIAL PRIMARY KEY,
    curso_id INTEGER NOT NULL REFERENCES cursos(id) ON DELETE CASCADE,
    autor_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
    titulo VARCHAR(150) NOT NULL,
    descripcion TEXT NOT NULL DEFAULT '',
    fase VARCHAR(20) NOT NULL DEFAULT 'Fase 1' CHECK (fase IN ('General', 'Fase 1', 'Fase 2', 'Fase 3')),
    tipo VARCHAR(20) NOT NULL DEFAULT 'enlace' CHECK (tipo IN ('archivo', 'enlace', 'video', 'documento')),
    url_recurso TEXT NOT NULL,
    nombre_archivo VARCHAR(255),
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 6. ACTIVIDADES
CREATE TABLE IF NOT EXISTS actividades (
    id SERIAL PRIMARY KEY,
    curso_id INTEGER NOT NULL REFERENCES cursos(id) ON DELETE CASCADE,
    autor_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
    titulo VARCHAR(150) NOT NULL,
    descripcion TEXT NOT NULL DEFAULT '',
    componente VARCHAR(20) NOT NULL DEFAULT 'continua1'
        CHECK (componente IN ('parcial1', 'continua1', 'parcial2', 'continua2', 'final', 'continua3')),
    fecha_limite TIMESTAMP,
    puntaje_maximo NUMERIC(4,2) NOT NULL DEFAULT 20.00 CHECK (puntaje_maximo > 0 AND puntaje_maximo <= 20),
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 7. ENTREGAS DE ACTIVIDADES
CREATE TABLE IF NOT EXISTS entregas (
    id SERIAL PRIMARY KEY,
    actividad_id INTEGER NOT NULL REFERENCES actividades(id) ON DELETE CASCADE,
    estudiante_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    comentario TEXT NOT NULL DEFAULT '',
    url_entrega TEXT,
    nombre_archivo VARCHAR(255),
    nota NUMERIC(4,2) CHECK (nota IS NULL OR (nota >= 0 AND nota <= 20)),
    retroalimentacion TEXT NOT NULL DEFAULT '',
    calificado_por INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
    fecha_entrega TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_calificacion TIMESTAMP,
    CONSTRAINT uq_entrega_actividad_estudiante UNIQUE (actividad_id, estudiante_id)
);

-- 8. CALIFICACIONES OFICIALES
CREATE TABLE IF NOT EXISTS calificaciones (
    id SERIAL PRIMARY KEY,
    matricula_id INTEGER UNIQUE NOT NULL REFERENCES matriculas(id) ON DELETE CASCADE,
    nota_parcial1 NUMERIC(4,2) CHECK (nota_parcial1 IS NULL OR (nota_parcial1 >= 0 AND nota_parcial1 <= 20)),
    nota_continua1 NUMERIC(4,2) CHECK (nota_continua1 IS NULL OR (nota_continua1 >= 0 AND nota_continua1 <= 20)),
    nota_parcial2 NUMERIC(4,2) CHECK (nota_parcial2 IS NULL OR (nota_parcial2 >= 0 AND nota_parcial2 <= 20)),
    nota_continua2 NUMERIC(4,2) CHECK (nota_continua2 IS NULL OR (nota_continua2 >= 0 AND nota_continua2 <= 20)),
    nota_final NUMERIC(4,2) CHECK (nota_final IS NULL OR (nota_final >= 0 AND nota_final <= 20)),
    nota_continua3 NUMERIC(4,2) CHECK (nota_continua3 IS NULL OR (nota_continua3 >= 0 AND nota_continua3 <= 20)),
    observaciones TEXT NOT NULL DEFAULT '',
    actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 9. EXTENSIÓN CALCULADORA DE PARCIALES 
CREATE TABLE IF NOT EXISTS asignaturas (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    nombre_curso VARCHAR(120) NOT NULL,
    creditos INTEGER NOT NULL DEFAULT 4 CHECK (creditos >= 1 AND creditos <= 10),
    nota_minima_aprobatoria NUMERIC(4,2) NOT NULL DEFAULT 10.50 CHECK (nota_minima_aprobatoria >= 0 AND nota_minima_aprobatoria <= 20),
    peso_parcial1 NUMERIC(5,2) NOT NULL DEFAULT 17.00 CHECK (peso_parcial1 >= 0 AND peso_parcial1 <= 100),
    nota_parcial1 NUMERIC(4,2) CHECK (nota_parcial1 IS NULL OR (nota_parcial1 >= 0 AND nota_parcial1 <= 20)),
    peso_continua1 NUMERIC(5,2) NOT NULL DEFAULT 13.00 CHECK (peso_continua1 >= 0 AND peso_continua1 <= 100),
    nota_continua1 NUMERIC(4,2) CHECK (nota_continua1 IS NULL OR (nota_continua1 >= 0 AND nota_continua1 <= 20)),
    peso_parcial2 NUMERIC(5,2) NOT NULL DEFAULT 17.00 CHECK (peso_parcial2 >= 0 AND peso_parcial2 <= 100),
    nota_parcial2 NUMERIC(4,2) CHECK (nota_parcial2 IS NULL OR (nota_parcial2 >= 0 AND nota_parcial2 <= 20)),
    peso_continua2 NUMERIC(5,2) NOT NULL DEFAULT 13.00 CHECK (peso_continua2 >= 0 AND peso_continua2 <= 100),
    nota_continua2 NUMERIC(4,2) CHECK (nota_continua2 IS NULL OR (nota_continua2 >= 0 AND nota_continua2 <= 20)),
    peso_final NUMERIC(5,2) NOT NULL DEFAULT 23.00 CHECK (peso_final >= 0 AND peso_final <= 100),
    nota_final NUMERIC(4,2) CHECK (nota_final IS NULL OR (nota_final >= 0 AND nota_final <= 20)),
    peso_continua3 NUMERIC(5,2) NOT NULL DEFAULT 17.00 CHECK (peso_continua3 >= 0 AND peso_continua3 <= 100),
    nota_continua3 NUMERIC(4,2) CHECK (nota_continua3 IS NULL OR (nota_continua3 >= 0 AND nota_continua3 <= 20)),
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_suma_pesos CHECK (
        ROUND(peso_parcial1 + peso_continua1 + peso_parcial2 + peso_continua2 + peso_final + peso_continua3, 2) = 100.00
    )
);

-- ÍNDICES
CREATE INDEX IF NOT EXISTS idx_usuarios_rol ON usuarios(rol);
CREATE INDEX IF NOT EXISTS idx_cursos_docente_id ON cursos(docente_id);
CREATE INDEX IF NOT EXISTS idx_matriculas_estudiante_id ON matriculas(estudiante_id);
CREATE INDEX IF NOT EXISTS idx_matriculas_curso_id ON matriculas(curso_id);
CREATE INDEX IF NOT EXISTS idx_materiales_curso_id ON materiales(curso_id);
CREATE INDEX IF NOT EXISTS idx_actividades_curso_id ON actividades(curso_id);
CREATE INDEX IF NOT EXISTS idx_entregas_actividad_id ON entregas(actividad_id);
CREATE INDEX IF NOT EXISTS idx_entregas_estudiante_id ON entregas(estudiante_id);
CREATE INDEX IF NOT EXISTS idx_asignaturas_usuario_id ON asignaturas(usuario_id);
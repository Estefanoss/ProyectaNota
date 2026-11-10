# ProyectaNota · Calculadora de Promedio Ponderado y Proyección de Notas

Proyecto Integrador Full Stack del curso **Introducción al Desarrollo Web (2026-II)** — Escuela Profesional de Ingeniería de Sistemas.

## Integrantes y Roles del Equipo
- **Anderson Josue Hinojosa Huaracha** — Desarrollador Backend & Base de Datos (Node.js, Express, PostgreSQL, Consultas Parametrizadas y Seguridad `bcryptjs` / `express-session`).
- **Kiara Bobbio Perez** — Desarrolladora Frontend (HTML5, CSS3, Bootstrap 5, Selector de Malla de Ingeniería de Sistemas, Simulador Matemático en Vivo e integración asíncrona con `Fetch API`).
- **Oscar Estefano Bobadilla Soto** — Quality Assurance (QA), Pruebas de API (Postman), Contenedorización con Docker (`Dockerfile` + `docker-compose.yml`) y Despliegue en la Nube (Render + Supabase PostgreSQL).

---

## Opción 1: Ejecución Rápida con Docker y Docker Compose (Recomendado)
Con Docker no necesitas instalar PostgreSQL ni crear tablas manualmente; `docker-compose.yml` descarga PostgreSQL 16, ejecuta automáticamente `database.sql` (creando las tablas y los 15 cursos de Ingeniería de Sistemas) y levanta el servidor Express y las páginas web:

1. Copia el archivo de variables de entorno:
   ```bash
   cp .env.example .env
   ```
2. Construye y levanta los contenedores en segundo plano:
   ```bash
   docker compose up -d --build
   ```
3. Abre en tu navegador: `http://localhost:3000`
4. Para ver los logs en vivo o apagar los contenedores:
   ```bash
   docker compose logs -f
   docker compose down
   ```

---

## Opción 2: Ejecución Local Tradicional (Sin Docker)
1. Tener instalado **Node.js (>=18)** y **PostgreSQL**.
2. Instalar dependencias:
   ```bash
   npm install
   ```
3. Crear la base de datos `gestion_academica` en PostgreSQL y ejecutar `database.sql`.
4. Copiar `.env.example` a `.env` y ajustar `DB_PASSWORD`.
5. Iniciar el servidor:
   ```bash
   npm start
   ```

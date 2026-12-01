# Proyecta Nota: Aula Virtual Universitaria + Calculadora de Parciales 

## Descripción de la aplicación web

Aplicación web full-stack cliente-servidor desarrollada para el curso **Introducción al Desarrollo Web**. Integra un Aula Virtual Universitaria (gestiona usuarios con roles Docente y Estudiante, cursos, matrículas, materiales por fases, actividades, entregas de archivos y calificaciones oficiales) con la extensión **Calculadora de Parciales**, una calculadora y simulador de promedio ponderado de parciales y proyección de nota mínima aprobatoria por curso.

## Equipo de Desarrollo

| Integrante | Rol | Porcentaje |
| :--- | :--- | :---: |
| Oscar Estefano Bobadilla Soto | Quality Assurance (QA), Pruebas y Documentación | 33.3% |
| Kiara Bobbio Perez | Desarrolladora Frontend (UI/UX, HTML5, CSS3, Fetch API) | 33.3% |
| Anderson Josue Hinojosa Huaracha | Desarrollador Backend (Node.js, Express, PostgreSQL/Supabase) | 33.3% |
| | **Total** | **100%** |

## Enlaces de Entregables

| Entregables | URL |
| :--- | :--- |
| Repositorio GitHub | https://github.com/Estefanoss/calculadora-de-parciales |
| Lab 07 | https://github.com/Estefanoss/calculadora-de-parciales/tree/main/Lab07 |
| Lab 08 | https://github.com/Estefanoss/calculadora-de-parciales/tree/main/Lab08 |
| Proyecto Final | https://github.com/Estefanoss/calculadora-de-parciales/tree/main/ProyectoFinal |

## Tecnología Utilizada

| Capa | Tecnología |
| :--- | :--- |
| **Frontend** | HTML5 semántico, CSS3 (Bootstrap + tema institucional), JavaScript (Fetch API) |
| **Backend** | Node.js, Express.js, Express Session, Multer, Bcryptjs |
| **Base de Datos** | PostgreSQL / Supabase (9 tablas) |
| **Control de Versiones y Pruebas** | Git, GitHub, Postman |
| **Contenedores / Despliegue** | Docker, Docker Compose, Supabase |

## Estructura del Proyecto (`ProyectoFinal/`)

```text
ProyectoFinal/
├── frontend/
│   ├── index.html
│   ├── register.html
│   ├── dashboard.html
│   ├── curso.html
│   ├── calculadora.html
│   ├── css/
│   │   └── styles.css
│   └── js/
│       ├── api.js
│       ├── auth.js
│       ├── calculadora.js
│       ├── curso.js
│       ├── dashboard.js
│       └── register.js
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   ├── middlewares/
│   ├── routes/
│   ├── utils/
│   ├── uploads/
│   ├── .env.example
│   ├── .gitignore
│   ├── Dockerfile
│   ├── docker-compose.yml
│   ├── package.json
│   └── server.js
└── database/
    └── database.sql
```
 ![image alt](https://github.com/Estefanoss/calculadora-de-parciales/blob/85f0b348c905080250fa7344e09056c4c580c0af/estructuraProyecto.png)


## Instrucciones de Instalación y Ejecución

### 1. Base de Datos (Supabase o PostgreSQL local)
1. Crear un proyecto en **Supabase** (o iniciar una instancia PostgreSQL local).
2. Ejecutar el script `ProyectoFinal/database/database.sql` en el **SQL Editor** de Supabase para crear las 9 tablas y cargar el catálogo oficial de cursos.

### 2. Backend y Frontend
```bash
cd ProyectoFinal/backend
cp .env.example .env
# Configurar DATABASE_URL (URI de Supabase) y SESSION_SECRET en .env
npm install
npm start
```
La aplicación estará disponible en `http://localhost:3000` (y el endpoint de verificación en `/api/health`).


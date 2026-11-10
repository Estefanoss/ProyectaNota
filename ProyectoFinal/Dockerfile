# ============================================================================
# DOCKERFILE: Contenedor de la Aplicación Full Stack (Node.js + Express + Frontend)
# Proyecto: ProyectaNota Universitaria
# ============================================================================

# 1. Imagen base oficial ligera de Node.js (versión LTS Alpine Linux)
FROM node:20-alpine

# 2. Definir el directorio de trabajo dentro del contenedor
WORKDIR /usr/src/app

# 3. Copiar primero package.json para aprovechar la caché de capas de Docker
COPY package*.json ./

# 4. Instalar únicamente las dependencias de producción
RUN npm install --omit=dev

# 5. Copiar el resto del código fuente (Backend: server.js, db.js, routes, controllers y Frontend: public/)
COPY . .

# 6. Exponer el puerto en el que escucha Express
EXPOSE 3000

# 7. Comando de inicio de la aplicación
CMD ["npm", "start"]

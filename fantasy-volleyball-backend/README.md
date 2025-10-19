# Docker
docker-compose.override.yml

# Database
mongodb-data/
redis-data/

// README.md content
# Fantasy Volleyball Backend

Backed completo para un juego de Fantasy Volleyball basado en LaLiga Fantasy, desarrollado con Node.js, TypeScript, Express y MongoDB.

## 🚀 Características Principales

- **Sistema de usuarios** con JWT authentication
- **Gestión de ligas** privadas y públicas
- **Mercado de jugadores** con precios dinámicos
- **Sistema de puntuación** basado en rendimiento real
- **Transferencias** con sistema de pujas y cláusulas
- **WebSocket** para actualizaciones en tiempo real
- **Tareas programadas** para actualización automática de precios
- **Docker** support para deployment fácil

## 🛠️ Tecnologías

- Node.js con TypeScript
- Express.js
- MongoDB con Mongoose
- JWT para autenticación
- Socket.io para WebSocket
- Docker y Docker Compose
- Cron jobs para tareas programadas

## 📦 Instalación

### Opción 1: Desarrollo Local

```bash
# Clonar repositorio
git clone <repo-url>
cd fantasy-volleyball-backend

# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env
# Editar .env con tus configuraciones

# Iniciar MongoDB localmente
# Asegúrate de tener MongoDB ejecutándose

# Ejecutar seed de la base de datos
npm run seed

# Iniciar en modo desarrollo
npm run dev
```

### Opción 2: Docker

```bash
# Clonar repositorio
git clone <repo-url>
cd fantasy-volleyball-backend

# Configurar variables de entorno
cp .env.example .env

# Iniciar con Docker Compose
docker-compose up -d

# Ejecutar seed
docker exec -it fantasy_volleyball_api npm run seed
```

## 📋 Scripts Disponibles

- `npm run dev` - Iniciar en modo desarrollo
- `npm run build` - Compilar TypeScript
- `npm start` - Iniciar en producción
- `npm run seed` - Poblar base de datos con datos de prueba
- `npm test` - Ejecutar tests

## 🌐 API Endpoints

### Autenticación
- `POST /api/v1/auth/register` - Registrar usuario
- `POST /api/v1/auth/login` - Iniciar sesión
- `GET /api/v1/auth/profile` - Obtener perfil

### Ligas
- `POST /api/v1/leagues` - Crear liga
- `POST /api/v1/leagues/join` - Unirse a liga
- `GET /api/v1/leagues/my-leagues` - Mis ligas

### Jugadores
- `GET /api/v1/players` - Lista de jugadores
- `GET /api/v1/players/:id` - Detalles de jugador

### Transferencias 
- `GET /api/v1/transfers/market` - Mercado de transferencias
- `POST /api/v1/transfers/buy` - Comprar jugador
- `POST /api/v1/transfers/sell` - Vender jugador

## 📊 Sistema de Puntuación

- **Remates ganadores**: 3 puntos
- **Bloqueos**: 2 puntos  
- **Saques directos**: 3 puntos
- **Defensas**: 1 punto
- **Asistencias**: 1 punto
- **Errores**: -1 punto
- **Capitán**: Puntúa x2

## 🔄 Tareas Automáticas

- Actualización de precios cada hora
- Procesamiento de partidos cada 15 minutos  
- Verificación de lesiones cada 6 horas
- Mantenimiento diario a las 3:00 AM

## 🐳 Docker

El proyecto incluye configuración completa de Docker con:
- API backend
- MongoDB
- Redis (para caché)
- Nginx (reverse proxy)

## 📝 Variables de Entorno

Ver `.env.example` para todas las variables necesarias.

## 🤝 Contribuir

1. Fork el proyecto
2. Crear branch para feature
3. Commit cambios
4. Push al branch
5. Crear Pull Request

## 📄 Licencia

MIT License
# RiftSchedule API

API REST del proyecto **RiftSchedule**, una aplicación web para organizar equipos amateur de League of Legends: jugadores, equipos y posiciones.

> Proyecto final del curso **JavaScript Avanzado** — Universidad Tecnológica del Perú (UTP)
> Alumno: **Fernando Loa** (U23245875) · Docente: **Iván Robles Fernández**

Frontend del proyecto: repositorio `.02-react` (React + Vite).

## Tecnologías

| Tecnología | Uso |
|---|---|
| Node.js + Express 5 | Servidor HTTP y rutas REST |
| PostgreSQL (Neon) | Base de datos en la nube |
| pg | Conexión a PostgreSQL con consultas parametrizadas |
| dotenv | Variables de entorno |
| cors | Permitir peticiones desde el frontend |
| API de Riot Games | Consulta del rango del jugador |

## Arquitectura por capas (DDD)

```
src/
├── domain/            → Reglas del negocio (qué es un jugador o equipo válido)
├── application/       → Casos de uso (registrar, asignar posición, obtener rango)
├── infrastructure/    → Tecnología concreta: PostgreSQL (SQL) y cliente de Riot
├── interfaces/http/   → Rutas, controladores, middlewares (entrada/salida HTTP)
├── shared/            → Errores comunes (400, 404, 409)
├── app.js             → Composición de dependencias
└── index.js           → Punto de entrada
```

Flujo de una petición:
`Ruta → Controlador → Servicio (aplicación) → Dominio (validación) → Repositorio (SQL) → PostgreSQL`

## Instalación

```bash
git clone <url-del-repositorio>
cd riftschedule-api
npm install
cp .env.example .env      # luego completa los valores reales
npm run db:init           # crea las tablas en la base de datos
npm run dev               # http://localhost:3000
```

## Variables de entorno

| Variable | Descripción |
|---|---|
| `PORT` | Puerto del servidor (por defecto 3000) |
| `DATABASE_URL` | Cadena de conexión de PostgreSQL (Neon) |
| `FRONTEND_URL` | Origen(es) permitido(s) por CORS, separados por coma |
| `RIOT_API_KEY` | Clave de desarrollador de Riot (opcional; vence cada 24 h) |

> El archivo `.env` contiene credenciales y **no se sube** al repositorio. Solo se versiona `.env.example`.

## Scripts

| Comando | Acción |
|---|---|
| `npm run dev` | Inicia la API con recarga automática |
| `npm start` | Inicia la API (producción) |
| `npm run db:init` | Crea las tablas a partir de `schema.sql` |

## Endpoints

### Salud
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/salud` | Verifica la API y la conexión a la base de datos |

### Jugadores
| Método | Ruta | Descripción | Respuesta |
|---|---|---|---|
| GET | `/api/jugadores` | Lista los jugadores | 200 |
| GET | `/api/jugadores/:id` | Obtiene un jugador | 200 / 404 |
| POST | `/api/jugadores` | Registra un jugador | 201 / 400 / 409 |
| PUT | `/api/jugadores/:id` | Actualiza un jugador | 200 / 400 / 404 / 409 |
| DELETE | `/api/jugadores/:id` | Elimina un jugador | 204 / 404 |
| POST | `/api/jugadores/sesion` | Acceso de prueba por Riot ID | 200 / 404 |
| GET | `/api/jugadores/:id/rango` | Rango de Riot (Solo/Dúo y Flexible) | 200 |

### Equipos
| Método | Ruta | Descripción | Respuesta |
|---|---|---|---|
| GET | `/api/equipos` | Lista equipos con su número de integrantes | 200 |
| GET | `/api/equipos/:id` | Obtiene un equipo con su plantilla | 200 / 404 |
| POST | `/api/equipos` | Crea un equipo | 201 / 400 / 409 |
| PUT | `/api/equipos/:id` | Actualiza un equipo | 200 / 400 / 404 / 409 |
| DELETE | `/api/equipos/:id` | Elimina un equipo | 204 / 404 |
| POST | `/api/equipos/:id/integrantes` | Asigna un jugador a una posición | 201 / 400 / 404 / 409 |
| DELETE | `/api/equipos/:id/integrantes/:jugadorId` | Quita a un jugador del equipo | 200 / 404 |

## Reglas del negocio

- El Riot ID tiene el formato `Nombre#TAG` y es único (sin distinguir mayúsculas).
- Posiciones: Top, Jungla, Mid, ADC, Support. Servidores: LAN, LAS.
- El nombre y la etiqueta del equipo son únicos.
- Un jugador solo puede pertenecer a **un** equipo y debe ser del mismo servidor que el equipo.
- Cada posición de un equipo puede ser ocupada por un solo jugador.
- No se puede cambiar la región de un equipo que tiene integrantes de otro servidor.

## Seguridad

- Consultas SQL parametrizadas (`$1, $2…`) para evitar inyección SQL.
- Validación en el dominio además de la validación del frontend.
- La clave de Riot solo existe en el servidor; el frontend nunca la recibe.
- Si la API de Riot falla, el endpoint de rango responde un motivo en lugar de un error (degradación elegante).
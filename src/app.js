import express from 'express'
import cors from 'cors'
import { saludRouter } from './interfaces/http/routes/salud.routes.js'
import { manejarErrores } from './interfaces/http/middlewares/manejarErrores.js'

import { jugadorRepository } from './infrastructure/repositories/PgJugadorRepository.js'
import { equipoRepository } from './infrastructure/repositories/PgEquipoRepository.js'
import { entrenamientoRepository } from './infrastructure/repositories/PgEntrenamientoRepository.js'
import { estadisticaRepository } from './infrastructure/repositories/PgEstadisticaRepository.js'
import { disponibilidadRepository } from './infrastructure/repositories/PgDisponibilidadRepository.js'
import { crearRiotCliente } from './infrastructure/riot/RiotApiClient.js'
import { crearJugadorService } from './application/jugadores/JugadorService.js'
import { crearRangoService } from './application/jugadores/RangoService.js'
import { crearEquipoService } from './application/equipos/EquipoService.js'
import { crearEntrenamientoService } from './application/entrenamientos/EntrenamientoService.js'
import { crearEstadisticaService } from './application/estadisticas/EstadisticaService.js'
import { crearDisponibilidadService } from './application/disponibilidad/DisponibilidadService.js'
import { crearJugadoresController } from './interfaces/http/controllers/jugadores.controller.js'
import { crearEquiposController } from './interfaces/http/controllers/equipos.controller.js'
import { crearEntrenamientosController } from './interfaces/http/controllers/entrenamientos.controller.js'
import { crearEstadisticasController } from './interfaces/http/controllers/estadisticas.controller.js'
import { crearDisponibilidadController } from './interfaces/http/controllers/disponibilidad.controller.js'
import { crearJugadoresRouter } from './interfaces/http/routes/jugadores.routes.js'
import { crearEquiposRouter } from './interfaces/http/routes/equipos.routes.js'
import { crearEntrenamientosRouter } from './interfaces/http/routes/entrenamientos.routes.js'
import { crearEstadisticasRouter } from './interfaces/http/routes/estadisticas.routes.js'
import { crearDisponibilidadRouter } from './interfaces/http/routes/disponibilidad.routes.js'

export function crearApp() {
  const app = express()

  const origenesPermitidos = (process.env.FRONTEND_URL || 'http://localhost:5173')
    .split(',')
    .map((origen) => origen.trim())

  app.use(cors({ origin: origenesPermitidos }))
  app.use(express.json())

  // Composición de dependencias: repositorios → servicios → controladores → rutas
  const jugadorService = crearJugadorService(jugadorRepository)
  const equipoService = crearEquipoService(equipoRepository, jugadorRepository)
  const riotCliente = crearRiotCliente(process.env.RIOT_API_KEY)
  const rangoService = crearRangoService(jugadorRepository, riotCliente)
  const entrenamientoService = crearEntrenamientoService(entrenamientoRepository, equipoRepository)
  const estadisticaService = crearEstadisticaService(estadisticaRepository)
  const disponibilidadService = crearDisponibilidadService(disponibilidadRepository, jugadorRepository, equipoRepository)

  app.use('/api/salud', saludRouter)
  app.use('/api/jugadores', crearJugadoresRouter(crearJugadoresController(jugadorService, rangoService)))
  app.use('/api/equipos', crearEquiposRouter(crearEquiposController(equipoService)))
  app.use('/api/entrenamientos', crearEntrenamientosRouter(crearEntrenamientosController(entrenamientoService)))
  app.use('/api/estadisticas', crearEstadisticasRouter(crearEstadisticasController(estadisticaService)))
  app.use('/api/disponibilidad', crearDisponibilidadRouter(crearDisponibilidadController(disponibilidadService)))

  app.use((req, res) => {
    res.status(404).json({ mensaje: 'Ruta no encontrada.' })
  })

  app.use(manejarErrores)

  return app
}
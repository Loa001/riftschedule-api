import { Router } from 'express'

export function crearDisponibilidadRouter(controlador) {
  const router = Router()

  router.get('/jugadores/:id', controlador.obtener)
  router.put('/jugadores/:id', controlador.guardar)
  router.get('/equipos/:id/coincidencias', controlador.coincidencias)

  return router
}
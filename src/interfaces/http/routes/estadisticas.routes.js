import { Router } from 'express'

export function crearEstadisticasRouter(controlador) {
  const router = Router()

  router.get('/', controlador.resumen)

  return router
}
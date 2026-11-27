import { Router } from 'express'

export function crearEntrenamientosRouter(controlador) {
  const router = Router()

  router.get('/', controlador.listar)
  router.post('/', controlador.programar)
  router.get('/:id', controlador.obtener)
  router.put('/:id', controlador.actualizar)
  router.delete('/:id', controlador.eliminar)
  router.post('/:id/cancelar', controlador.cancelar)
  router.put('/:id/respuesta', controlador.responder)
  router.put('/:id/asistencia', controlador.registrarAsistencia)

  return router
}
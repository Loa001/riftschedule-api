import { leerId } from '../utils/parametros.js'

export function crearEntrenamientosController(servicio) {
  return {
    async listar(req, res) {
      res.json(await servicio.listar(req.query))
    },

    async obtener(req, res) {
      res.json(await servicio.obtener(leerId(req.params.id)))
    },

    async programar(req, res) {
      res.status(201).json(await servicio.programar(req.body))
    },

    async actualizar(req, res) {
      res.json(await servicio.actualizar(leerId(req.params.id), req.body))
    },

    async cancelar(req, res) {
      res.json(await servicio.cancelar(leerId(req.params.id)))
    },

    async eliminar(req, res) {
      await servicio.eliminar(leerId(req.params.id))
      res.status(204).end()
    },

    async responder(req, res) {
      res.json(await servicio.responder(leerId(req.params.id), req.body))
    },

    async registrarAsistencia(req, res) {
      res.json(await servicio.registrarAsistencia(leerId(req.params.id), req.body))
    },
  }
}
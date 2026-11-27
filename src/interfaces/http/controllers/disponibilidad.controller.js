import { leerId } from '../utils/parametros.js'

export function crearDisponibilidadController(servicio) {
  return {
    async obtener(req, res) {
      res.json(await servicio.obtener(leerId(req.params.id)))
    },

    async guardar(req, res) {
      res.json(await servicio.guardar(leerId(req.params.id), req.body))
    },

    async coincidencias(req, res) {
      res.json(await servicio.coincidencias(leerId(req.params.id)))
    },
  }
}
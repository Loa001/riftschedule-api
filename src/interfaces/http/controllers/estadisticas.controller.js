export function crearEstadisticasController(servicio) {
  return {
    async resumen(req, res) {
      res.json(await servicio.resumen(req.query))
    },
  }
}
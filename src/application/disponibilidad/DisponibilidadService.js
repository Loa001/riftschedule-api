import { calcularCoincidencias, crearFranjas } from '../../domain/disponibilidad/Disponibilidad.js'
import { ErrorNoEncontrado } from '../../shared/errors.js'

export function crearDisponibilidadService(disponibilidadRepositorio, jugadorRepositorio, equipoRepositorio) {
  async function verificarJugador(jugadorId) {
    const jugador = await jugadorRepositorio.buscarPorId(jugadorId)
    if (!jugador) {
      throw new ErrorNoEncontrado('No existe un jugador con ese identificador.')
    }
  }

  return {
    async obtener(jugadorId) {
      await verificarJugador(jugadorId)
      return disponibilidadRepositorio.listarPorJugador(jugadorId)
    },

    async guardar(jugadorId, datos) {
      await verificarJugador(jugadorId)
      const franjas = crearFranjas(datos)
      await disponibilidadRepositorio.reemplazar(jugadorId, franjas)
      return disponibilidadRepositorio.listarPorJugador(jugadorId)
    },

    async coincidencias(equipoId) {
      const equipo = await equipoRepositorio.buscarPorId(equipoId)
      if (!equipo) {
        throw new ErrorNoEncontrado('No existe un equipo con ese identificador.')
      }

      const [integrantes, registros] = await Promise.all([
        equipoRepositorio.listarIntegrantes(equipoId),
        disponibilidadRepositorio.listarPorEquipo(equipoId),
      ])

      return {
        equipo: { id: equipo.id, nombre: equipo.nombre, etiqueta: equipo.etiqueta, region: equipo.region },
        ...calcularCoincidencias(registros, integrantes),
      }
    },
  }
}
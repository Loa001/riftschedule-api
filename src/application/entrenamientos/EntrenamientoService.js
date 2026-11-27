import {
  crearEntrenamiento,
  crearFiltros,
  crearRegistroAsistencia,
  crearRespuesta,
  verificarAsistenciaPermitida,
  verificarEditable,
  verificarRespuestaPermitida,
} from '../../domain/entrenamiento/Entrenamiento.js'
import { ErrorConflicto, ErrorNoEncontrado } from '../../shared/errors.js'

export function crearEntrenamientoService(entrenamientoRepositorio, equipoRepositorio) {
  async function buscarEntrenamiento(id) {
    const entrenamiento = await entrenamientoRepositorio.buscarPorId(id)
    if (!entrenamiento) {
      throw new ErrorNoEncontrado('No existe un entrenamiento con ese identificador.')
    }
    return entrenamiento
  }

  async function obtener(id) {
    const entrenamiento = await buscarEntrenamiento(id)
    const participantes = await entrenamientoRepositorio.listarParticipantes(id)
    return { ...entrenamiento, participantes }
  }

  async function verificarSinCruce(entrenamiento, excluirId = null) {
    const cruce = await entrenamientoRepositorio.buscarCruce(
      entrenamiento.equipoId,
      entrenamiento.fechaHora,
      entrenamiento.duracionMinutos,
      excluirId
    )
    if (cruce) {
      throw new ErrorConflicto(`El horario se cruza con el entrenamiento «${cruce.titulo}» del mismo equipo.`)
    }
  }

  return {
    listar(consulta) {
      return entrenamientoRepositorio.listar(crearFiltros(consulta))
    },

    obtener,

    async programar(datos) {
      const entrenamiento = crearEntrenamiento(datos)

      const equipo = await equipoRepositorio.buscarPorId(entrenamiento.equipoId)
      if (!equipo) {
        throw new ErrorNoEncontrado('No existe un equipo con ese identificador.')
      }

      const integrantes = await equipoRepositorio.listarIntegrantes(entrenamiento.equipoId)
      if (integrantes.length === 0) {
        throw new ErrorConflicto('El equipo no tiene integrantes. Asigna jugadores antes de programar un entrenamiento.')
      }

      await verificarSinCruce(entrenamiento)

      const id = await entrenamientoRepositorio.crear(
        entrenamiento,
        integrantes.map((integrante) => integrante.jugadorId)
      )
      return obtener(id)
    },

    async actualizar(id, datos) {
      const actual = await buscarEntrenamiento(id)
      verificarEditable(actual)

      const entrenamiento = crearEntrenamiento({ ...datos, equipoId: actual.equipoId })
      await verificarSinCruce(entrenamiento, id)

      await entrenamientoRepositorio.actualizar(id, entrenamiento)
      return obtener(id)
    },

    async cancelar(id) {
      const actual = await buscarEntrenamiento(id)
      verificarEditable(actual)
      await entrenamientoRepositorio.cambiarEstado(id, 'Cancelado')
      return obtener(id)
    },

    async eliminar(id) {
      await buscarEntrenamiento(id)
      await entrenamientoRepositorio.eliminar(id)
    },

    async responder(id, datos) {
      const actual = await buscarEntrenamiento(id)
      verificarRespuestaPermitida(actual)

      const { jugadorId, respuesta } = crearRespuesta(datos)
      const actualizado = await entrenamientoRepositorio.responder(id, jugadorId, respuesta)
      if (!actualizado) {
        throw new ErrorNoEncontrado('Ese jugador no está convocado a este entrenamiento.')
      }
      return obtener(id)
    },

    async registrarAsistencia(id, datos) {
      const actual = await buscarEntrenamiento(id)
      verificarAsistenciaPermitida(actual)

      const registros = crearRegistroAsistencia(datos)
      const participantes = await entrenamientoRepositorio.listarParticipantes(id)
      const convocados = new Set(participantes.map((p) => p.jugadorId))

      if (registros.some((registro) => !convocados.has(registro.jugadorId))) {
        throw new ErrorConflicto('Solo se puede registrar la asistencia de jugadores convocados.')
      }

      await entrenamientoRepositorio.registrarAsistencia(id, registros)
      return obtener(id)
    },
  }
}
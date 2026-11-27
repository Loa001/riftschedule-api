import { crearFiltros } from '../../domain/entrenamiento/Entrenamiento.js'
import { resumirAsistencia } from '../../domain/estadistica/Asistencia.js'
import { ErrorValidacion } from '../../shared/errors.js'

function sumar(lista, campo) {
  return lista.reduce((total, elemento) => total + elemento[campo], 0)
}

export function crearEstadisticaService(estadisticaRepositorio) {
  return {
    async resumen(consulta) {
      const { estado, ...filtros } = crearFiltros(consulta)

      let jugadorSesionId = null
      if (consulta?.sesionId) {
        jugadorSesionId = Number(consulta.sesionId)
        if (!Number.isInteger(jugadorSesionId) || jugadorSesionId <= 0) {
          throw new ErrorValidacion({ sesionId: 'El jugador de la sesión no es válido.' })
        }
      }

      const [registros, entrenamientos, porJugador, porEquipo, proximos] = await Promise.all([
        estadisticaRepositorio.contarRegistros(),
        estadisticaRepositorio.contarEntrenamientos(filtros),
        estadisticaRepositorio.asistenciaPorJugador(filtros),
        estadisticaRepositorio.asistenciaPorEquipo(filtros),
        estadisticaRepositorio.proximosEntrenamientos(filtros, jugadorSesionId),
      ])

      return {
        filtros: { ...filtros, estado },
        totales: { ...registros, ...entrenamientos },
        asistencia: resumirAsistencia(sumar(porJugador, 'asistencias'), sumar(porJugador, 'ausencias')),
        porJugador: porJugador
          .map((j) => ({ ...j, ...resumirAsistencia(j.asistencias, j.ausencias) }))
          .sort((a, b) => b.porcentaje - a.porcentaje || b.sesiones - a.sesiones),
        porEquipo: porEquipo.map((e) => ({ ...e, ...resumirAsistencia(e.asistencias, e.ausencias) })),
        proximos,
      }
    },
  }
}
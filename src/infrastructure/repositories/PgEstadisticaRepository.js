import { pool } from '../database/pool.js'

function condicionesDeFiltros(filtros, valores, { jugadorDirecto = false } = {}) {
  const condiciones = []

  if (filtros.equipoId) {
    valores.push(filtros.equipoId)
    condiciones.push(`en.equipo_id = $${valores.length}`)
  }
  if (filtros.desde) {
    valores.push(filtros.desde)
    condiciones.push(`en.fecha_hora >= $${valores.length}`)
  }
  if (filtros.hasta) {
    valores.push(filtros.hasta)
    condiciones.push(`en.fecha_hora <= $${valores.length}`)
  }
  if (filtros.jugadorId) {
    valores.push(filtros.jugadorId)
    condiciones.push(
      jugadorDirecto
        ? `a.jugador_id = $${valores.length}`
        : `EXISTS (SELECT 1 FROM asistencias x WHERE x.entrenamiento_id = en.id AND x.jugador_id = $${valores.length})`
    )
  }

  return condiciones
}

function aWhere(condiciones) {
  return condiciones.length > 0 ? `AND ${condiciones.join(' AND ')}` : ''
}

export const estadisticaRepository = {
  async contarRegistros() {
    const { rows } = await pool.query(
      `SELECT (SELECT COUNT(*) FROM jugadores)::int AS jugadores,
              (SELECT COUNT(*) FROM equipos)::int   AS equipos`
    )
    return rows[0]
  },

  async contarEntrenamientos(filtros) {
    const valores = []
    const where = aWhere(condicionesDeFiltros(filtros, valores))

    const { rows } = await pool.query(
      `SELECT COUNT(*) FILTER (WHERE en.estado = 'Programado' AND en.fecha_hora > NOW())::int  AS programados,
              COUNT(*) FILTER (WHERE en.estado = 'Programado' AND en.fecha_hora <= NOW())::int AS "sinRegistrar",
              COUNT(*) FILTER (WHERE en.estado = 'Realizado')::int                             AS realizados,
              COUNT(*) FILTER (WHERE en.estado = 'Cancelado')::int                             AS cancelados
       FROM entrenamientos en
       WHERE TRUE ${where}`,
      valores
    )
    return rows[0]
  },

  async asistenciaPorJugador(filtros) {
    const valores = []
    const where = aWhere(condicionesDeFiltros(filtros, valores, { jugadorDirecto: true }))

    const { rows } = await pool.query(
      `SELECT j.id AS "jugadorId", j.nombre, j.riot_id AS "riotId",
              COUNT(*) FILTER (WHERE a.asistio = TRUE)::int  AS asistencias,
              COUNT(*) FILTER (WHERE a.asistio = FALSE)::int AS ausencias
       FROM asistencias a
       JOIN entrenamientos en ON en.id = a.entrenamiento_id
       JOIN jugadores j ON j.id = a.jugador_id
       WHERE en.estado = 'Realizado' AND a.asistio IS NOT NULL ${where}
       GROUP BY j.id
       ORDER BY j.nombre`,
      valores
    )
    return rows
  },

  async asistenciaPorEquipo(filtros) {
    const valores = []
    const where = aWhere(condicionesDeFiltros(filtros, valores))

    const { rows } = await pool.query(
      `SELECT eq.id AS "equipoId", eq.nombre, eq.etiqueta,
              COUNT(DISTINCT en.id)::int                       AS realizados,
              COUNT(a.jugador_id) FILTER (WHERE a.asistio = TRUE)::int  AS asistencias,
              COUNT(a.jugador_id) FILTER (WHERE a.asistio = FALSE)::int AS ausencias
       FROM entrenamientos en
       JOIN equipos eq ON eq.id = en.equipo_id
       LEFT JOIN asistencias a ON a.entrenamiento_id = en.id
       WHERE en.estado = 'Realizado' ${where}
       GROUP BY eq.id
       ORDER BY eq.nombre`,
      valores
    )
    return rows
  },

  async proximosEntrenamientos(filtros, jugadorSesionId = null, limite = 5) {
    const valores = [jugadorSesionId]
    const where = aWhere(condicionesDeFiltros(filtros, valores))
    valores.push(limite)

    const { rows } = await pool.query(
      `SELECT en.id, en.titulo, en.fecha_hora AS "fechaHora", en.duracion_minutos AS "duracionMinutos",
              eq.nombre AS "equipoNombre", eq.etiqueta AS "equipoEtiqueta",
              mia.respuesta AS "miRespuesta"
       FROM entrenamientos en
       JOIN equipos eq ON eq.id = en.equipo_id
       LEFT JOIN asistencias mia ON mia.entrenamiento_id = en.id AND mia.jugador_id = $1
       WHERE en.estado = 'Programado' AND en.fecha_hora > NOW() ${where}
       ORDER BY en.fecha_hora
       LIMIT $${valores.length}`,
      valores
    )
    return rows
  },
}
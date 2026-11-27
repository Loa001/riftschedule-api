import { pool } from '../database/pool.js'

const CONSULTA_BASE = `
  SELECT en.id, en.equipo_id AS "equipoId", eq.nombre AS "equipoNombre", eq.etiqueta AS "equipoEtiqueta",
         en.titulo, en.fecha_hora AS "fechaHora", en.duracion_minutos AS "duracionMinutos",
         en.estado, en.notas, en.creado_en AS "creadoEn",
         COUNT(a.jugador_id)::int                                   AS "convocados",
         COUNT(a.jugador_id) FILTER (WHERE a.respuesta = 'Confirmado')::int AS "confirmados",
         COUNT(a.jugador_id) FILTER (WHERE a.respuesta = 'Rechazado')::int  AS "rechazados",
         COUNT(a.jugador_id) FILTER (WHERE a.asistio = TRUE)::int           AS "asistentes"
  FROM entrenamientos en
  JOIN equipos eq ON eq.id = en.equipo_id
  LEFT JOIN asistencias a ON a.entrenamiento_id = en.id`

export const entrenamientoRepository = {
  async listar(filtros = {}) {
    const condiciones = []
    const valores = []

    if (filtros.equipoId) {
      valores.push(filtros.equipoId)
      condiciones.push(`en.equipo_id = $${valores.length}`)
    }
    if (filtros.estado) {
      valores.push(filtros.estado)
      condiciones.push(`en.estado = $${valores.length}`)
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
        `EXISTS (SELECT 1 FROM asistencias x WHERE x.entrenamiento_id = en.id AND x.jugador_id = $${valores.length})`
      )
    }

    const where = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : ''

    const { rows } = await pool.query(
      `${CONSULTA_BASE} ${where} GROUP BY en.id, eq.id ORDER BY en.fecha_hora DESC`,
      valores
    )
    return rows
  },

  async buscarPorId(id) {
    const { rows } = await pool.query(
      `${CONSULTA_BASE} WHERE en.id = $1 GROUP BY en.id, eq.id`,
      [id]
    )
    return rows[0] ?? null
  },

  async listarParticipantes(entrenamientoId) {
    const { rows } = await pool.query(
      `SELECT a.jugador_id AS "jugadorId", j.nombre, j.riot_id AS "riotId",
              ej.posicion, a.respuesta, a.asistio
       FROM asistencias a
       JOIN entrenamientos en ON en.id = a.entrenamiento_id
       JOIN jugadores j ON j.id = a.jugador_id
       LEFT JOIN equipo_jugadores ej ON ej.jugador_id = a.jugador_id AND ej.equipo_id = en.equipo_id
       WHERE a.entrenamiento_id = $1
       ORDER BY array_position(ARRAY['Top', 'Jungla', 'Mid', 'ADC', 'Support'], ej.posicion), j.nombre`,
      [entrenamientoId]
    )
    return rows
  },

  async buscarCruce(equipoId, inicio, duracionMinutos, excluirId = null) {
    const { rows } = await pool.query(
      `SELECT id, titulo
       FROM entrenamientos
       WHERE equipo_id = $1
         AND estado <> 'Cancelado'
         AND fecha_hora < $2::timestamptz + $3 * INTERVAL '1 minute'
         AND fecha_hora + duracion_minutos * INTERVAL '1 minute' > $2::timestamptz
         AND ($4::int IS NULL OR id <> $4)
       LIMIT 1`,
      [equipoId, inicio, duracionMinutos, excluirId]
    )
    return rows[0] ?? null
  },

  async crear({ equipoId, titulo, fechaHora, duracionMinutos, notas }, jugadorIds) {
    const cliente = await pool.connect()

    try {
      await cliente.query('BEGIN')

      const { rows } = await cliente.query(
        `INSERT INTO entrenamientos (equipo_id, titulo, fecha_hora, duracion_minutos, notas)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [equipoId, titulo, fechaHora, duracionMinutos, notas]
      )
      const id = rows[0].id

      await cliente.query(
        `INSERT INTO asistencias (entrenamiento_id, jugador_id)
         SELECT $1, UNNEST($2::int[])`,
        [id, jugadorIds]
      )

      await cliente.query('COMMIT')
      return id
    } catch (error) {
      await cliente.query('ROLLBACK')
      throw error
    } finally {
      cliente.release()
    }
  },

  async actualizar(id, { titulo, fechaHora, duracionMinutos, notas }) {
    await pool.query(
      `UPDATE entrenamientos
       SET titulo = $1, fecha_hora = $2, duracion_minutos = $3, notas = $4
       WHERE id = $5`,
      [titulo, fechaHora, duracionMinutos, notas, id]
    )
  },

  async cambiarEstado(id, estado) {
    await pool.query('UPDATE entrenamientos SET estado = $1 WHERE id = $2', [estado, id])
  },

  async eliminar(id) {
    const { rowCount } = await pool.query('DELETE FROM entrenamientos WHERE id = $1', [id])
    return rowCount > 0
  },

  async responder(entrenamientoId, jugadorId, respuesta) {
    const { rowCount } = await pool.query(
      `UPDATE asistencias SET respuesta = $3, actualizado_en = NOW()
       WHERE entrenamiento_id = $1 AND jugador_id = $2`,
      [entrenamientoId, jugadorId, respuesta]
    )
    return rowCount > 0
  },

  async registrarAsistencia(entrenamientoId, registros) {
    const cliente = await pool.connect()

    try {
      await cliente.query('BEGIN')

      for (const { jugadorId, asistio } of registros) {
        await cliente.query(
          `UPDATE asistencias SET asistio = $3, actualizado_en = NOW()
           WHERE entrenamiento_id = $1 AND jugador_id = $2`,
          [entrenamientoId, jugadorId, asistio]
        )
      }

      await cliente.query(`UPDATE entrenamientos SET estado = 'Realizado' WHERE id = $1`, [entrenamientoId])

      await cliente.query('COMMIT')
    } catch (error) {
      await cliente.query('ROLLBACK')
      throw error
    } finally {
      cliente.release()
    }
  },
}
import { pool } from '../database/pool.js'

export const disponibilidadRepository = {
  async listarPorJugador(jugadorId) {
    const { rows } = await pool.query(
      `SELECT dia_semana AS dia, hora
       FROM disponibilidades
       WHERE jugador_id = $1
       ORDER BY dia_semana, hora`,
      [jugadorId]
    )
    return rows
  },

  async reemplazar(jugadorId, franjas) {
    const cliente = await pool.connect()

    try {
      await cliente.query('BEGIN')
      await cliente.query('DELETE FROM disponibilidades WHERE jugador_id = $1', [jugadorId])

      if (franjas.length > 0) {
        await cliente.query(
          `INSERT INTO disponibilidades (jugador_id, dia_semana, hora)
           SELECT $1, UNNEST($2::smallint[]), UNNEST($3::smallint[])`,
          [jugadorId, franjas.map((f) => f.dia), franjas.map((f) => f.hora)]
        )
      }

      await cliente.query('COMMIT')
    } catch (error) {
      await cliente.query('ROLLBACK')
      throw error
    } finally {
      cliente.release()
    }
  },

  async listarPorEquipo(equipoId) {
    const { rows } = await pool.query(
      `SELECT d.jugador_id AS "jugadorId", j.nombre, d.dia_semana AS dia, d.hora
       FROM disponibilidades d
       JOIN equipo_jugadores ej ON ej.jugador_id = d.jugador_id
       JOIN jugadores j ON j.id = d.jugador_id
       WHERE ej.equipo_id = $1
       ORDER BY d.dia_semana, d.hora, j.nombre`,
      [equipoId]
    )
    return rows
  },
}
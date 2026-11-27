import { ErrorNoEncontrado } from '../../shared/errors.js'

const COLAS = { RANKED_SOLO_5x5: 'soloQ', RANKED_FLEX_SR: 'flex' }
const DURACION_CACHE_MS = 2 * 60 * 1000

function mensajeSegunEstado(estado) {
  if (estado === 401 || estado === 403) return 'La clave de la API de Riot venció o no es válida.'
  if (estado === 404) return 'Riot no encontró una cuenta con ese Riot ID.'
  if (estado === 429) return 'Se alcanzó el límite de consultas a Riot. Intenta en unos minutos.'
  if (estado === 0) return 'No se pudo conectar con los servidores de Riot.'
  return 'La API de Riot no está disponible en este momento.'
}

function resumirClasificacion(entrada) {
  const partidas = entrada.wins + entrada.losses

  return {
    liga: entrada.tier,
    division: entrada.rank,
    puntos: entrada.leaguePoints,
    victorias: entrada.wins,
    derrotas: entrada.losses,
    porcentajeVictorias: partidas > 0 ? Math.round((entrada.wins / partidas) * 100) : 0,
  }
}

export function crearRangoService(jugadorRepositorio, riotCliente) {
  const cache = new Map()

  return {
    async obtenerRango(id) {
      const jugador = await jugadorRepositorio.buscarPorId(id)
      if (!jugador) {
        throw new ErrorNoEncontrado('No existe un jugador con ese identificador.')
      }

      if (!riotCliente.configurado) {
        return { disponible: false, motivo: 'La integración con Riot no está configurada en el servidor.' }
      }

      const clave = `${jugador.riotId.toLowerCase()}|${jugador.servidor}`
      const guardado = cache.get(clave)
      if (guardado && guardado.expira > Date.now()) {
        return guardado.datos
      }

      try {
        const [nombre, tag] = jugador.riotId.split('#')
        const cuenta = await riotCliente.buscarCuenta(nombre, tag)
        const entradas = await riotCliente.buscarClasificaciones(cuenta.puuid, jugador.servidor)

        const datos = {
          disponible: true,
          riotId: `${cuenta.gameName}#${cuenta.tagLine}`,
          soloQ: null,
          flex: null,
        }

        for (const entrada of entradas) {
          const cola = COLAS[entrada.queueType]
          if (cola) datos[cola] = resumirClasificacion(entrada)
        }

        cache.set(clave, { datos, expira: Date.now() + DURACION_CACHE_MS })
        return datos
      } catch (error) {
        if (!error.esErrorRiot) throw error
        return { disponible: false, motivo: mensajeSegunEstado(error.estado) }
      }
    },
  }
}
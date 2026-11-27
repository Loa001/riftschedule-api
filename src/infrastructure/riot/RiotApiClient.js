const REGION = 'americas'
const PLATAFORMAS = { LAN: 'la1', LAS: 'la2' }
const TIEMPO_LIMITE_MS = 5000

export class ErrorRiot extends Error {
  constructor(estado) {
    super(`La API de Riot respondió con estado ${estado}.`)
    this.estado = estado
    this.esErrorRiot = true
  }
}

export function crearRiotCliente(apiKey) {
  async function consultar(url) {
    let respuesta

    try {
      respuesta = await fetch(url, {
        headers: { 'X-Riot-Token': apiKey },
        signal: AbortSignal.timeout(TIEMPO_LIMITE_MS),
      })
    } catch {
      throw new ErrorRiot(0)
    }

    if (!respuesta.ok) {
      throw new ErrorRiot(respuesta.status)
    }

    return respuesta.json()
  }

  return {
    configurado: Boolean(apiKey),

    buscarCuenta(nombre, tag) {
      return consultar(
        `https://${REGION}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/` +
          `${encodeURIComponent(nombre)}/${encodeURIComponent(tag)}`
      )
    },

    buscarClasificaciones(puuid, servidor) {
      const plataforma = PLATAFORMAS[servidor]
      return consultar(
        `https://${plataforma}.api.riotgames.com/lol/league/v4/entries/by-puuid/${encodeURIComponent(puuid)}`
      )
    },
  }
}
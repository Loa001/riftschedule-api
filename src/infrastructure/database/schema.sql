-- Jugadores registrados en RiftSchedule
CREATE TABLE IF NOT EXISTS jugadores (
  id         SERIAL PRIMARY KEY,
  nombre     VARCHAR(30) NOT NULL,
  riot_id    VARCHAR(30) NOT NULL,
  posicion   VARCHAR(10) NOT NULL CHECK (posicion IN ('Top', 'Jungla', 'Mid', 'ADC', 'Support')),
  servidor   VARCHAR(5)  NOT NULL CHECK (servidor IN ('LAN', 'LAS')),
  creado_en  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Un Riot ID no puede repetirse (sin importar mayúsculas)
CREATE UNIQUE INDEX IF NOT EXISTS jugadores_riot_id_unico ON jugadores (LOWER(riot_id));

-- Equipos
CREATE TABLE IF NOT EXISTS equipos (
  id         SERIAL PRIMARY KEY,
  nombre     VARCHAR(30) NOT NULL,
  etiqueta   VARCHAR(5)  NOT NULL,
  region     VARCHAR(5)  NOT NULL CHECK (region IN ('LAN', 'LAS')),
  creado_en  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS equipos_nombre_unico   ON equipos (LOWER(nombre));
CREATE UNIQUE INDEX IF NOT EXISTS equipos_etiqueta_unica ON equipos (LOWER(etiqueta));

-- Relación equipo-jugador: quién ocupa cada posición
CREATE TABLE IF NOT EXISTS equipo_jugadores (
  equipo_id   INTEGER NOT NULL REFERENCES equipos(id)   ON DELETE CASCADE,
  jugador_id  INTEGER NOT NULL REFERENCES jugadores(id) ON DELETE CASCADE,
  posicion    VARCHAR(10) NOT NULL CHECK (posicion IN ('Top', 'Jungla', 'Mid', 'ADC', 'Support')),
  PRIMARY KEY (equipo_id, posicion),
  UNIQUE (jugador_id)
);
-- ===== Sprint 3: entrenamientos y asistencia =====
CREATE TABLE IF NOT EXISTS entrenamientos (
  id               SERIAL PRIMARY KEY,
  equipo_id        INTEGER      NOT NULL REFERENCES equipos(id) ON DELETE CASCADE,
  titulo           VARCHAR(60)  NOT NULL,
  fecha_hora       TIMESTAMPTZ  NOT NULL,
  duracion_minutos INTEGER      NOT NULL CHECK (duracion_minutos BETWEEN 30 AND 300),
  estado           VARCHAR(12)  NOT NULL DEFAULT 'Programado'
                   CHECK (estado IN ('Programado', 'Realizado', 'Cancelado')),
  notas            VARCHAR(200) NOT NULL DEFAULT '',
  creado_en        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS entrenamientos_equipo_fecha ON entrenamientos (equipo_id, fecha_hora);

CREATE TABLE IF NOT EXISTS asistencias (
  entrenamiento_id INTEGER     NOT NULL REFERENCES entrenamientos(id) ON DELETE CASCADE,
  jugador_id       INTEGER     NOT NULL REFERENCES jugadores(id) ON DELETE CASCADE,
  respuesta        VARCHAR(12) NOT NULL DEFAULT 'Pendiente'
                   CHECK (respuesta IN ('Pendiente', 'Confirmado', 'Rechazado')),
  asistio          BOOLEAN,
  actualizado_en   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (entrenamiento_id, jugador_id)
);

CREATE TABLE IF NOT EXISTS disponibilidades (
  jugador_id INTEGER  NOT NULL REFERENCES jugadores(id) ON DELETE CASCADE,
  dia_semana SMALLINT NOT NULL CHECK (dia_semana BETWEEN 0 AND 6),
  hora       SMALLINT NOT NULL CHECK (hora BETWEEN 0 AND 23),
  PRIMARY KEY (jugador_id, dia_semana, hora)
);
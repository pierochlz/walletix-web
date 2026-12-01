// Interfaz que refleja el DTO de la API de Walletix (mismos nombres de campo que el JSON)

export type EstadoDesafio = 'EN_PROGRESO' | 'COMPLETADO' | 'VENCIDO' | 'ABANDONADO';

// A challenge the user is in ("Day 5 of 7")
export interface Participacion {
  idUsuarioDesafio: number;
  idDesafio: number;
  titulo: string;
  descripcion: string;
  tipo: string | null;
  oficial: boolean;
  diaActual: number;
  duracionDias: number;
  porcentaje: number;
  ahorroEstimado: number;
  montoObjetivo: number;
  puntosRecompensa: number;
  estadoDesafio: EstadoDesafio;
  registradoHoy: boolean;
  fechaFin: string;
  diasRestantes: number;
}

// Top of the center: level, effectiveness, protected money and streak
export interface ResumenDesafios {
  nivel: number;
  nombreNivel: string;
  xp: number;
  xpInicioNivel: number;
  xpSiguienteNivel: number | null;
  retosSuperados: number;
  retosTotales: number;
  dineroBlindado: number;
  racha: number;
  activos: Participacion[];
  historial: Participacion[];
}

// Official challenge with the requirements the user is missing (US27, US28)
export interface DesafioDisponible {
  idDesafio: number;
  titulo: string;
  descripcion: string;
  tipo: string | null;
  montoObjetivo: number;
  puntosRecompensa: number;
  duracionDias: number;
  fechaInicio: string;
  fechaFin: string;
  edadMinima: number;
  participantes: number;
  puedeUnirse: boolean;
  requisitosFaltantes: string[];
}

// Answer of "Register today's progress"
export interface ResultadoProgreso {
  xpGanado: number;
  diaActual: number;
  duracionDias: number;
  completado: boolean;
  puntosRecompensa: number;
  logrosDesbloqueados: string[];
}

// Medalla of the showcase (US30)
export interface Medalla {
  idLogro: number;
  nombre: string;
  descripcion: string;
  puntos: number;
  desbloqueada: boolean;
  avanceActual: number | null;
  avanceMeta: number | null;
}

// "Create a new challenge" form (US29)
export interface DesafioPersonal {
  tipo: string;
  titulo?: string | null;
  duracionDias: number;
  montoObjetivo: number;
}

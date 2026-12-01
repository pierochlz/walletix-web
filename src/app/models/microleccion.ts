// Interfaz que refleja el DTO de la API de Walletix (mismos nombres de campo que el JSON)

// Card of the list: lesson ("leccion") or tip ("tip"). If it is locked, "condicion" says how to unlock it (US33)
export interface Microleccion {
  idMicroleccion: number;
  titulo: string;
  descripcion: string;
  categoria: string;
  tipo: 'leccion' | 'tip' | string;
  minutosLectura: number;
  preguntas: number;
  puntosRecompensa: number;
  bloqueado: boolean;
  condicion: string | null;
  favorito: boolean;
  aprobado: boolean;
  mejorPuntaje: number | null;
}

// Quiz question WITHOUT the correct answer (the API grades the quiz)
export interface PreguntaQuiz {
  idPregunta: number;
  enunciado: string;
  opciones: { letra: string; texto: string }[];
}

// An opened lesson or tip (US34)
export interface DetalleMicroleccion {
  resumen: Microleccion;
  contenido: string;
  tituloQuiz: string;
  puntajeAprobatorio: number;
  preguntas: PreguntaQuiz[];
}

// Result of the quiz (US35)
export interface RetroalimentacionQuiz {
  idPregunta: number;
  enunciado: string;
  respuestaUsuario: string;
  respuestaCorrecta: string;
  textoCorrecto: string;
  acerto: boolean;
  explicacion: string;
}

export interface ResultadoQuiz {
  puntaje: number;
  correctas: number;
  total: number;
  puntajeAprobatorio: number;
  aprobado: boolean;
  primeraVezAprobado: boolean;
  puntosGanados: number;
  logrosDesbloqueados: string[];
  retroalimentacion: RetroalimentacionQuiz[];
}

// Answer of the favorite toggle (US32)
export interface ResultadoFavorito {
  idMicroleccion: number;
  favorito: boolean;
  totalFavoritos: number;
}

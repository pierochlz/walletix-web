// Interfaz que refleja el DTO de la API de Walletix (mismos nombres de campo que el JSON)

export interface MetaAhorro {
  idMetaAhorro: number;
  titulo: string;
  montoObjetivo: number;
  montoActual: number;
  fechaLimite: string;
  estadoMetaAhorro: string;
  idUsuario: number;
}

// Interfaz que refleja el DTO de la API de Walletix (mismos nombres de campo que el JSON)

// Notification of the panel (US22-US24). estadoNotificacion: true = read
export interface Notificacion {
  idNotificacion: number;
  idUsuario: number;
  titulo: string;
  tipo: string; // alerta, logro, reto...
  mensaje: string;
  estadoNotificacion: boolean;
  fechaNotificacion: string | null; // Peru's local time; null in old notifications
}

// US25: automatic notifications the user wants to receive
export interface PreferenciasNotificacion {
  alerta: boolean;
  logro: boolean;
  reto: boolean;
}

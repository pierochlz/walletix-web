// Interfaz que refleja el DTO de la API de Walletix (mismos nombres de campo que el JSON)

export interface Usuario {
  idUsuario: number;
  nombreUsuario: string;
  correoUsuario: string;
  contrasenaUsuario?: string; // only sent when registering
  telefonoUsuario: number;
  fechaNacimientoUsuario: string; // yyyy-MM-dd
  segmentoUsuario: string;
  saldoActualUsuario: number;
  puntosGamificacionUsuario: number;
  estadoUsuario?: number;
}

// Body of POST /login and its response
export interface LoginSolicitud {
  correo: string;
  contrasena: string;
}

export interface LoginRespuesta {
  token: string;
}

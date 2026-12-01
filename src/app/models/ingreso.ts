// Interfaz que refleja el DTO de la API de Walletix (mismos nombres de campo que el JSON)

export interface Ingreso {
  idIngreso: number;
  monto: number;
  fecha: string;
  tipoIngreso: string;
  frecuencia: string;
  fuente: string;
  descripcion: string;
  idUsuario: number;
  idCategoria: number;
}

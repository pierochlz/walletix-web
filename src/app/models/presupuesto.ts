// Interfaz que refleja el DTO de la API de Walletix (mismos nombres de campo que el JSON)

export interface Presupuesto {
  idPresupuesto: number;
  mes: number;
  anio: number;
  montoAsignado: number;
  idUsuario: number;
  idCategoria: number;
  estado?: number; // 1 = active (default in the API)
}

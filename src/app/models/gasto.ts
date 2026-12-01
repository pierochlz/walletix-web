// Interfaz que refleja el DTO de la API de Walletix (mismos nombres de campo que el JSON)

export interface Gasto {
  idGasto: number;
  idUsuario: number;
  idCategoria: number;
  idComerciante: number;
  descripcionGasto: string;
  montoGasto: number;
  fechaGasto: string;
  metodoPagoGasto: string;
  fijoGasto: boolean;
  alertaPresupuesto?: string; // US15: only in the response when the expense goes over the monthly budget
  avisoReto?: string; // only in the response when the expense breaks a challenge in progress (that day is lost)
}

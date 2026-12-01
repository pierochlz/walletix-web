// Interfaz que refleja el DTO de la API de Walletix (mismos nombres de campo que el JSON)

export interface Comercio {
  idComerciante: number;
  idCategoria: number;
  nombreComerciante: string;
  urlLogoComerciante?: string; // optional: the API saves a default one
  idUsuario?: number | null; // null = default merchant (everyone sees it); otherwise, the owner's id
  predeterminadoComerciante?: boolean;
}

// Interfaz que refleja el DTO de la API de Walletix (mismos nombres de campo que el JSON)

export interface Categoria {
  idCategoria: number;
  idUsuario: number;
  nombreCategoria: string;
  tipoCategoria: 'gasto' | 'ingreso';
  urlIconoCategoria: string;
  colorHexCategoria: string;
  predeterminadoCategoria: boolean;
}

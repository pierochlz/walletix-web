import { Injectable } from '@angular/core';
import { CrudService } from './crud.service';
import { Categoria } from '../models/categoria';

// CRUD de /categorias (listar, buscar, registrar, modificar y eliminar vienen de CrudService)
@Injectable({ providedIn: 'root' })
export class CategoriaService extends CrudService<Categoria> {
  constructor() {
    super('categorias');
  }
}

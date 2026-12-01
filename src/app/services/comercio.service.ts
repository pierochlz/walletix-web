import { Injectable } from '@angular/core';
import { CrudService } from './crud.service';
import { Comercio } from '../models/comercio';

// CRUD de /comercios (listar, buscar, registrar, modificar y eliminar vienen de CrudService)
@Injectable({ providedIn: 'root' })
export class ComercioService extends CrudService<Comercio> {
  constructor() {
    super('comercios');
  }
}

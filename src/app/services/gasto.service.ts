import { Injectable } from '@angular/core';
import { CrudService } from './crud.service';
import { Gasto } from '../models/gasto';

// CRUD de /gastos (listar, buscar, registrar, modificar y eliminar vienen de CrudService)
@Injectable({ providedIn: 'root' })
export class GastoService extends CrudService<Gasto> {
  constructor() {
    super('gastos');
  }
}

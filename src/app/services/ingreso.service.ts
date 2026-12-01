import { Injectable } from '@angular/core';
import { CrudService } from './crud.service';
import { Ingreso } from '../models/ingreso';

// CRUD de /ingresos (listar, buscar, registrar, modificar y eliminar vienen de CrudService)
@Injectable({ providedIn: 'root' })
export class IngresoService extends CrudService<Ingreso> {
  constructor() {
    super('ingresos');
  }
}

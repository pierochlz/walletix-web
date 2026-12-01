import { Injectable } from '@angular/core';
import { CrudService } from './crud.service';
import { Presupuesto } from '../models/presupuesto';

// CRUD de /presupuestos (listar, buscar, registrar, modificar y eliminar vienen de CrudService)
@Injectable({ providedIn: 'root' })
export class PresupuestoService extends CrudService<Presupuesto> {
  constructor() {
    super('presupuestos');
  }
}

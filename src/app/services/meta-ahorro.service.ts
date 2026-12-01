import { Injectable } from '@angular/core';
import { CrudService } from './crud.service';
import { MetaAhorro } from '../models/meta-ahorro';

// CRUD de /metas-ahorro (listar, buscar, registrar, modificar y eliminar vienen de CrudService)
@Injectable({ providedIn: 'root' })
export class MetaAhorroService extends CrudService<MetaAhorro> {
  constructor() {
    super('metas-ahorro');
  }
}

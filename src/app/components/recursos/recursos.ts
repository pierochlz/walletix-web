import { Component, inject } from '@angular/core';
import { avisosGasto } from '../../utils/desafios';
import { AutenticacionService } from '../../services/autenticacion.service';
import { CatalogoStore } from '../../services/catalogo.store';
import { COLORES_CATEGORIA, ICONO_CATEGORIA_DEFECTO } from '../../utils/iconos-categoria';
import { hoyLocal } from '../../utils/fechas';
import { NotificacionStore } from '../../services/notificacion.store';
import { Gasto } from '../../models/gasto';
import { CategoriaService } from '../../services/categoria.service';
import { ComercioService } from '../../services/comercio.service';
import { GastoService } from '../../services/gasto.service';
import { IngresoService } from '../../services/ingreso.service';
import { MetaAhorroService } from '../../services/meta-ahorro.service';
import { ConfiguracionRecurso, OpcionSelect } from '../../models/configuracion-recurso';
import { PaginaRecurso } from '../compartido/pagina-recurso';

// Each page only describes its fields; PaginaRecurso draws the table and the form.

const options = (prefix: string, values: string[]): (() => OpcionSelect[]) => () =>
  values.map((v) => ({ value: v, label: `${prefix}.${v}` }));
export const meses = (): OpcionSelect[] => Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: `month.${i + 1}` }));

// Same limits as the API:
// - incomes and expenses: from January 1st of last year until today
// - budgets: from this year to 5 years ahead, up to S/ 1,000,000 (see presupuestos/presupuestos.ts)
export const ANIO_ACTUAL = new Date().getFullYear();
const firstAllowedDate = () => `${ANIO_ACTUAL - 1}-01-01`;

// The logged-in user is the owner of every record that is created
export function valoresPropietario() {
  const auth = inject(AutenticacionService);
  return () => ({ idUsuario: auth.user()?.idUsuario ?? 0 });
}

// Incomes and expenses change the balance in the API: reload the user so the dashboard shows the new balance
function reloadBalance() {
  const auth = inject(AutenticacionService);
  return () => auth.loadCurrentUser().subscribe({ error: () => {} });
}

@Component({
  selector: 'app-gastos',
  imports: [PaginaRecurso],
  template: `<app-pagina-recurso [config]="config" />`,
})
export class Gastos {
  private lookups = inject(CatalogoStore);
  private notifications = inject(NotificacionStore);
  private reload = reloadBalance();
  readonly config: ConfiguracionRecurso = {
    titleKey: 'expenses.title',
    icon: 'shopping_cart',
    idKey: 'idGasto',
    service: inject(GastoService),
    defaults: valoresPropietario(),
    // New balance + bell counter (an expense over the budget creates a notification)
    afterChange: () => {
      this.reload();
      this.notifications.refresh();
    },
    // US15: the API answers with "alertaPresupuesto" when the expense goes over the monthly budget
    // ...and "avisoReto" when it breaks a challenge in progress (e.g. a delivery during "No delivery days")
    warningFromResponse: (response) => avisosGasto(response as Gasto | null),
    fields: [
      { key: 'descripcionGasto', label: 'expenses.description', type: 'text', required: true, maxLength: 100 },
      { key: 'montoGasto', label: 'expenses.amount', type: 'number', required: true, min: 0.01, format: 'currency' },
      { key: 'fechaGasto', label: 'expenses.date', type: 'date', required: true, format: 'date', minDate: firstAllowedDate, maxDate: hoyLocal },
      { key: 'idCategoria', label: 'expenses.category', type: 'select', required: true, options: this.lookups.expenseCategories, format: 'option' },
      // Only the merchants of the chosen category (the API checks the same rule)
      { key: 'idComerciante', label: 'expenses.merchant', type: 'select', required: true, options: this.lookups.merchantOptions, format: 'option', filterBy: 'idCategoria' },
      {
        key: 'metodoPagoGasto', label: 'expenses.method', type: 'select', required: true, translate: true, format: 'option',
        options: options('method', ['efectivo', 'tarjeta', 'yape', 'transferencia']),
      },
      { key: 'fijoGasto', label: 'expenses.fixed', type: 'checkbox', format: 'bool' },
    ],
  };
}

@Component({
  selector: 'app-ingresos',
  imports: [PaginaRecurso],
  template: `<app-pagina-recurso [config]="config" />`,
})
export class Ingresos {
  private lookups = inject(CatalogoStore);
  readonly config: ConfiguracionRecurso = {
    titleKey: 'incomes.title',
    icon: 'payments',
    idKey: 'idIngreso',
    service: inject(IngresoService),
    defaults: valoresPropietario(),
    afterChange: reloadBalance(),
    fields: [
      { key: 'fuente', label: 'incomes.source', type: 'text', required: true, maxLength: 100 },
      { key: 'monto', label: 'incomes.amount', type: 'number', required: true, min: 0.01, format: 'currency' },
      { key: 'fecha', label: 'incomes.date', type: 'date', required: true, format: 'date', minDate: firstAllowedDate, maxDate: hoyLocal },
      { key: 'idCategoria', label: 'incomes.category', type: 'select', required: true, options: this.lookups.incomeCategories, format: 'option' },
      { key: 'tipoIngreso', label: 'incomes.type', type: 'select', required: true, translate: true, format: 'option', options: options('incomeType', ['fijo', 'variable']) },
      {
        key: 'frecuencia', label: 'incomes.frequency', type: 'select', required: true, translate: true, format: 'option',
        options: options('frequency', ['unica', 'semanal', 'quincenal', 'mensual']),
      },
      { key: 'descripcion', label: 'incomes.description', type: 'text', maxLength: 200, inTable: false },
    ],
  };
}

@Component({
  selector: 'app-metas-ahorro',
  imports: [PaginaRecurso],
  template: `<app-pagina-recurso [config]="config" />`,
})
export class MetasAhorro {
  readonly config: ConfiguracionRecurso = {
    titleKey: 'goals.title',
    icon: 'savings',
    idKey: 'idMetaAhorro',
    service: inject(MetaAhorroService),
    defaults: valoresPropietario(),
    // Creating or completing a goal can unlock achievements: reload the points shown in the app
    afterChange: reloadBalance(),
    fields: [
      { key: 'titulo', label: 'goals.name', type: 'text', required: true, maxLength: 150 },
      { key: 'montoObjetivo', label: 'goals.target', type: 'number', required: true, min: 0.01, format: 'currency' },
      { key: 'montoActual', label: 'goals.current', type: 'number', required: true, min: 0, format: 'currency' },
      { key: 'fechaLimite', label: 'goals.deadline', type: 'date', required: true, format: 'date' },
      {
        key: 'estadoMetaAhorro', label: 'goals.status', type: 'select', required: true, translate: true, format: 'option',
        options: options('goalStatus', ['activa', 'cumplida', 'pausada']),
      },
    ],
  };
}

@Component({
  selector: 'app-categorias',
  imports: [PaginaRecurso],
  template: `<app-pagina-recurso [config]="config" />`,
})
export class Categorias {
  private lookups = inject(CatalogoStore);
  private auth = inject(AutenticacionService);
  private readonly isAdmin = this.auth.isAdmin();
  readonly config: ConfiguracionRecurso = {
    titleKey: 'categories.title',
    icon: 'category',
    idKey: 'idCategoria',
    service: inject(CategoriaService),
    defaults: valoresPropietario(),
    afterChange: () => this.lookups.refresh(),
    // Default categories belong to everyone: only an ADMIN can change them (the API checks it too)
    canEditRow: (row) => this.isAdmin || !row['predeterminadoCategoria'],
    lockedKey: 'categories.locked',
    infoKey: this.isAdmin ? 'categories.infoAdmin' : 'categories.info',
    initialValues: () => ({ urlIconoCategoria: ICONO_CATEGORIA_DEFECTO, colorHexCategoria: COLORES_CATEGORIA[4].hex, tipoCategoria: 'gasto' }),
    fields: [
      { key: 'urlIconoCategoria', label: 'categories.icon', type: 'icon', required: true, format: 'icon' },
      { key: 'nombreCategoria', label: 'categories.name', type: 'text', required: true, maxLength: 50 },
      {
        key: 'tipoCategoria', label: 'categories.type', type: 'select', required: true, translate: true, format: 'option',
        options: options('categoryType', ['gasto', 'ingreso']),
      },
      { key: 'colorHexCategoria', label: 'categories.color', type: 'color', required: true, pattern: '^#[0-9A-Fa-f]{6}$', inTable: false },
      // Only an ADMIN sees the check to make a category visible to all users
      { key: 'predeterminadoCategoria', label: 'categories.default', type: 'checkbox', format: 'bool', inForm: this.isAdmin },
    ],
  };
}

@Component({
  selector: 'app-comercios',
  imports: [PaginaRecurso],
  template: `<app-pagina-recurso [config]="config" />`,
})
export class Comercios {
  private lookups = inject(CatalogoStore);
  private auth = inject(AutenticacionService);
  private readonly isAdmin = this.auth.isAdmin();
  readonly config: ConfiguracionRecurso = {
    titleKey: 'merchants.title',
    icon: 'storefront',
    idKey: 'idComerciante',
    service: inject(ComercioService),
    afterChange: () => this.lookups.refresh(),
    // Same pattern as categories: default merchants belong to everyone, only an ADMIN changes them
    canEditRow: (row) => this.isAdmin || !row['predeterminadoComerciante'],
    lockedKey: 'merchants.locked',
    infoKey: this.isAdmin ? 'merchants.infoAdmin' : 'merchants.info',
    fields: [
      { key: 'nombreComerciante', label: 'merchants.name', type: 'text', required: true, maxLength: 50 },
      // The merchant shows the icon of its category (no logo URL to type)
      { key: 'idCategoria', label: 'merchants.category', type: 'select', required: true, options: this.lookups.expenseCategories, format: 'option' },
      { key: 'predeterminadoComerciante', label: 'merchants.default', type: 'checkbox', format: 'bool', inForm: false },
    ],
  };
}

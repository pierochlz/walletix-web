import { computed, inject, Injectable, signal } from '@angular/core';
import { OpcionSelect } from '../models/configuracion-recurso';
import { iconoCategoria } from '../utils/iconos-categoria';
import { Categoria } from '../models/categoria';
import { Comercio } from '../models/comercio';
import { CategoriaService } from './categoria.service';
import { ComercioService } from './comercio.service';

// Keeps categories and merchants in memory to fill the selects and show names in the tables
@Injectable({ providedIn: 'root' })
export class CatalogoStore {
  private categoryService = inject(CategoriaService);
  private merchantService = inject(ComercioService);

  readonly categories = signal<Categoria[]>([]);
  readonly merchants = signal<Comercio[]>([]);

  readonly expenseCategories = computed(() => this.toOptions(this.categories().filter((c) => c.tipoCategoria === 'gasto')));
  readonly incomeCategories = computed(() => this.toOptions(this.categories().filter((c) => c.tipoCategoria === 'ingreso')));
  readonly allCategories = computed(() => this.toOptions(this.categories()));
  // Each merchant shows the icon and color of its category
  readonly merchantOptions = computed(() =>
    this.merchants().map((m) => {
      const category = this.categories().find((c) => c.idCategoria === m.idCategoria);
      return {
        value: m.idComerciante,
        label: m.nombreComerciante,
        group: m.idCategoria,
        icon: iconoCategoria(category?.urlIconoCategoria),
        color: category?.colorHexCategoria,
      };
    }),
  );

  refresh(): void {
    this.categoryService.list().subscribe({ next: (list) => this.categories.set(list), error: () => {} });
    this.merchantService.list().subscribe({ next: (list) => this.merchants.set(list), error: () => {} });
  }

  // The selects show the icon of each category with its color
  private toOptions(list: Categoria[]): OpcionSelect[] {
    return list.map((c) => ({
      value: c.idCategoria,
      label: c.nombreCategoria,
      icon: iconoCategoria(c.urlIconoCategoria),
      color: c.colorHexCategoria,
    }));
  }
}

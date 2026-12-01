import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { filter, forkJoin, switchMap } from 'rxjs';
import { mensajeErrorApi } from '../../utils/error-api';
import { AutenticacionService } from '../../services/autenticacion.service';
import { NivelPresupuesto, moverMes, resumirMes, PORCENTAJE_ALERTA } from '../../utils/resumen-presupuesto';
import { iconoCategoria } from '../../utils/iconos-categoria';
import { soloPropios } from '../../utils/propiedad';
import { IdiomaService } from '../../services/idioma.service';
import { TraducirPipe } from '../../i18n/traducir.pipe';
import { CatalogoStore } from '../../services/catalogo.store';
import { Gasto } from '../../models/gasto';
import { Presupuesto } from '../../models/presupuesto';
import { GastoService } from '../../services/gasto.service';
import { PresupuestoService } from '../../services/presupuesto.service';
import { ConfirmarDialog } from '../compartido/confirmar-dialog';
import { ConfiguracionRecurso } from '../../models/configuracion-recurso';
import { FormularioRecursoDialog } from '../compartido/formulario-recurso-dialog';
import { ANIO_ACTUAL, meses, valoresPropietario } from '../recursos/recursos';
import { Esqueleto } from '../compartido/esqueleto';

// Budgets by month: the user moves between months and sees, per category,
// how much was assigned, how much was spent and how much is left (green / amber / red).
@Component({
  selector: 'app-presupuestos',
  imports: [MatButtonModule, MatCardModule, MatIconModule, MatProgressBarModule, MatTooltipModule, CurrencyPipe, TraducirPipe, Esqueleto],
  templateUrl: './presupuestos.html',
  styleUrl: './presupuestos.css',
})
export class Presupuestos implements OnInit {
  readonly i18n = inject(IdiomaService);
  private auth = inject(AutenticacionService);
  private lookups = inject(CatalogoStore);
  private budgetService = inject(PresupuestoService);
  private expenseService = inject(GastoService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);

  readonly warningPercent = PORCENTAJE_ALERTA;

  // Same form (and same limits as the API) for creating and editing a budget
  private readonly config: ConfiguracionRecurso = {
    titleKey: 'budgets.title',
    icon: 'account_balance_wallet',
    idKey: 'idPresupuesto',
    service: this.budgetService,
    defaults: valoresPropietario(),
    fields: [
      { key: 'idCategoria', label: 'budgets.category', type: 'select', required: true, options: this.lookups.expenseCategories },
      { key: 'mes', label: 'budgets.month', type: 'select', required: true, translate: true, options: meses },
      { key: 'anio', label: 'budgets.year', type: 'number', required: true, min: ANIO_ACTUAL, max: ANIO_ACTUAL + 5 },
      { key: 'montoAsignado', label: 'budgets.amount', type: 'number', required: true, min: 0.01, max: 1_000_000, format: 'currency' },
    ],
  };

  private readonly today = new Date();
  readonly year = signal(this.today.getFullYear());
  readonly month = signal(this.today.getMonth() + 1);

  readonly budgets = signal<Presupuesto[]>([]);
  readonly expenses = signal<Gasto[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);

  // Everything on the screen comes from here: it is recalculated when the month or the data change
  readonly summary = computed(() => {
    const myId = this.auth.user()?.idUsuario; // an ADMIN receives everyone's records: only mine count here
    return resumirMes(soloPropios(this.budgets(), myId), soloPropios(this.expenses(), myId), this.year(), this.month());
  });

  readonly monthTitle = computed(() => `${this.i18n.t('month.' + this.month())} ${this.year()}`);
  readonly isCurrentMonth = computed(
    () => this.year() === this.today.getFullYear() && this.month() === this.today.getMonth() + 1,
  );
  // The API only accepts budgets from this year on, so past years are read-only
  readonly canCreate = computed(() => this.year() >= ANIO_ACTUAL);

  // Navigation limits: expenses go back to January of last year, budgets up to 5 years ahead
  readonly canGoBack = computed(() => this.year() > ANIO_ACTUAL - 1 || this.month() > 1);
  readonly canGoForward = computed(() => this.year() < ANIO_ACTUAL + 5 || this.month() < 12);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    forkJoin({ budgets: this.budgetService.list(), expenses: this.expenseService.list() }).subscribe({
      next: ({ budgets, expenses }) => {
        this.budgets.set(budgets);
        this.expenses.set(expenses);
        this.loading.set(false);
        this.loadError.set(null);
      },
      error: (err) => {
        this.loading.set(false);
        this.loadError.set(mensajeErrorApi(err, this.i18n.t('app.connectionError')));
      },
    });
  }

  move(delta: number): void {
    const next = moverMes(this.year(), this.month(), delta);
    this.year.set(next.year);
    this.month.set(next.month);
  }

  goToCurrentMonth(): void {
    this.year.set(this.today.getFullYear());
    this.month.set(this.today.getMonth() + 1);
  }

  categoryName(idCategoria: number): string {
    return this.lookups.categories().find((c) => c.idCategoria === idCategoria)?.nombreCategoria ?? '—';
  }

  categoryColor(idCategoria: number): string {
    return this.lookups.categories().find((c) => c.idCategoria === idCategoria)?.colorHexCategoria ?? 'inherit';
  }

  categoryIconOf(idCategoria: number): string {
    return iconoCategoria(this.lookups.categories().find((c) => c.idCategoria === idCategoria)?.urlIconoCategoria);
  }

  levelIcon(level: NivelPresupuesto): string {
    return { ok: 'check_circle', warning: 'warning', over: 'error' }[level];
  }

  // New budget: the month on screen (and the category, from "expenses without a budget") is already filled
  create(idCategoria?: number): void {
    this.openForm(null, { idCategoria, mes: this.month(), anio: this.year() });
  }

  edit(budget: Presupuesto): void {
    this.openForm(budget);
  }

  remove(budget: Presupuesto): void {
    this.dialog
      .open(ConfirmarDialog, { width: '420px', maxWidth: '95vw' })
      .afterClosed()
      .pipe(
        filter((confirmed) => confirmed === true),
        switchMap(() => this.budgetService.delete(budget.idPresupuesto)),
      )
      .subscribe({
        next: () => this.done('form.deleted'),
        error: (err) => this.snackBar.open(mensajeErrorApi(err, this.i18n.t('form.error')), 'OK', { duration: 5000 }),
      });
  }

  private openForm(item: Presupuesto | null, initial?: Record<string, unknown>): void {
    this.dialog
      .open(FormularioRecursoDialog, { data: { config: this.config, item, initial }, width: '640px', maxWidth: '95vw' })
      .afterClosed()
      .pipe(filter((result): result is { body: Presupuesto } => !!result))
      .subscribe(({ body }) => {
        // Show the month where the budget was saved (it may be another one), so it does not "disappear"
        this.year.set(Number(body.anio));
        this.month.set(Number(body.mes));
        this.done('form.saved');
      });
  }

  private done(messageKey: string): void {
    this.snackBar.open(this.i18n.t(messageKey), 'OK', { duration: 3000 });
    this.load();
  }
}

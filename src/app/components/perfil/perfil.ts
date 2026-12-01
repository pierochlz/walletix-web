import { fechaNacimientoMaxima, hoyLocal, EDAD_MINIMA, edadMinimaValidator } from '../../utils/fechas';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, computed, effect, inject, linkedSignal, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroupDirective, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatRadioModule } from '@angular/material/radio';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { NotificacionStore } from '../../services/notificacion.store';
import { PreferenciasNotificacion } from '../../models/notificacion';
import { forkJoin, of } from 'rxjs';
import { maxDosDecimales } from '../../utils/validadores';
import { FormsModule } from '@angular/forms';
import { Tema, TEMAS, iconoTema, TemaService } from '../../services/tema.service';
import { Idioma } from '../../services/idioma.service';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { filter, finalize, switchMap } from 'rxjs';
import { DatosEliminarCuenta, EliminarCuentaDialog } from './eliminar-cuenta-dialog';
import { mensajeErrorApi } from '../../utils/error-api';
import { AutenticacionService } from '../../services/autenticacion.service';
import { IdiomaService } from '../../services/idioma.service';
import { TraducirPipe } from '../../i18n/traducir.pipe';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DesafioService } from '../../services/desafio.service';
import { progresoNivel } from '../../utils/desafios';
import { CatalogoStore } from '../../services/catalogo.store';
import { ResumenDesafios, Medalla } from '../../models/desafio';
import { Gasto } from '../../models/gasto';
import { Ingreso } from '../../models/ingreso';
import { MetaAhorro } from '../../models/meta-ahorro';
import { soloPropios } from '../../utils/propiedad';
import { edadEn, estadisticasFinancieras, iniciales, habitosGasto } from '../../utils/estadisticas-perfil';
import { GastoService } from '../../services/gasto.service';
import { IngresoService } from '../../services/ingreso.service';
import { MetaAhorroService } from '../../services/meta-ahorro.service';
import { Esqueleto } from '../compartido/esqueleto';

// US36: my profile with my financial statistics and spending habits,
// plus edit my data (PUT /usuarios/actualiza) and change my password (PUT /usuarios/contrasena)
@Component({
  selector: 'app-perfil',
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatRadioModule,
    MatCheckboxModule,
    FormsModule,
    MatProgressBarModule,
    RouterLink,
    CurrencyPipe,
    DecimalPipe,
    TraducirPipe, Esqueleto,
  ],
  templateUrl: './perfil.html',
  styleUrl: './perfil.css',
})
export class Perfil implements OnInit {
  private fb = inject(FormBuilder);
  private dialog = inject(MatDialog);
  readonly auth = inject(AutenticacionService);
  private snackBar = inject(MatSnackBar);
  readonly i18n = inject(IdiomaService);
  private expenseService = inject(GastoService);
  private incomeService = inject(IngresoService);
  private goalService = inject(MetaAhorroService);
  private challenges = inject(DesafioService);
  private lookups = inject(CatalogoStore);
  private themes = inject(TemaService);
  private notificationStore = inject(NotificacionStore);
  private route = inject(ActivatedRoute);

  // US25: null until the API answers (the checkboxes are disabled meanwhile)
  readonly notifyPrefs = signal<PreferenciasNotificacion | null>(null);
  readonly notifyTypes: (keyof PreferenciasNotificacion)[] = ['alerta', 'logro', 'reto'];
  readonly savingPrefs = signal(false);

  setNotify(type: keyof PreferenciasNotificacion, value: boolean): void {
    this.notifyPrefs.update((p) => (p ? { ...p, [type]: value } : p));
  }

  // ---------- US37: preferences (applied and saved when the user confirms) ----------
  readonly themeOptions = TEMAS;
  readonly iconoTema = iconoTema;
  // linkedSignal: if the theme or language changes from the toolbar, the card shows the new value
  readonly pendingTheme = linkedSignal<Tema>(() => this.themes.theme());
  readonly pendingLang = linkedSignal<Idioma>(() => this.i18n.lang());

  savePreferences(): void {
    this.themes.setTheme(this.pendingTheme());
    this.i18n.setLang(this.pendingLang());
    // US25: the notification types are saved in the API (they apply on every device)
    const prefs = this.notifyPrefs();
    this.savingPrefs.set(true);
    forkJoin([prefs ? this.notificationStore.savePreferences(prefs) : of(null)]).subscribe({
      next: () => {
        this.savingPrefs.set(false);
        this.snackBar.open(this.i18n.t('preferences.saved'), 'OK', { duration: 3000, panelClass: 'snack-success' });
      },
      error: (err) => {
        this.savingPrefs.set(false);
        this.snackBar.open(mensajeErrorApi(err, this.i18n.t('form.error')), 'OK', { duration: 6000 });
      },
    });
  }

  // ---------- US36: statistics and spending habits (only MY records, also for an ADMIN) ----------
  private readonly allExpenses = signal<Gasto[]>([]);
  private readonly allIncomes = signal<Ingreso[]>([]);
  private readonly allGoals = signal<MetaAhorro[]>([]);
  readonly loaded = signal(0); // how many of the 3 lists arrived
  readonly summary = signal<ResumenDesafios | null>(null);
  readonly medals = signal<Medalla[]>([]);
  private readonly myId = computed(() => this.auth.user()?.idUsuario);
  private readonly expenses = computed(() => soloPropios(this.allExpenses(), this.myId()));
  private readonly categoryNames = computed(() => new Map(this.lookups.categories().map((c) => [c.idCategoria, c.nombreCategoria])));

  readonly iniciales = computed(() => iniciales(this.auth.user()?.nombreUsuario));
  readonly age = computed(() => edadEn(this.auth.user()?.fechaNacimientoUsuario, hoyLocal()));
  readonly stats = computed(() =>
    estadisticasFinancieras(this.expenses(), soloPropios(this.allIncomes(), this.myId()), soloPropios(this.allGoals(), this.myId()), hoyLocal()),
  );
  readonly habits = computed(() => habitosGasto(this.expenses(), this.categoryNames(), hoyLocal()));
  readonly levelPercent = computed(() => {
    const s = this.summary();
    return s ? progresoNivel(s) : 0;
  });
  readonly medalsUnlocked = computed(() => this.medals().filter((m) => m.desbloqueada).length);

  categoryName(id: number): string {
    return this.categoryNames().get(id) ?? '—';
  }

  weekdayName(day: number): string {
    // 2026-11-22 was a Sunday (day 0)
    const name = new Intl.DateTimeFormat(this.i18n.locale(), { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, 10, 22 + day)));
    return name.charAt(0).toUpperCase() + name.slice(1); // "martes" -> "Martes"
  }

  ngOnInit(): void {
    if (this.lookups.categories().length === 0) this.lookups.refresh();
    const done = () => this.loaded.update((n) => n + 1);
    this.expenseService.list().subscribe({ next: (list) => this.allExpenses.set(list), error: done, complete: done });
    this.incomeService.list().subscribe({ next: (list) => this.allIncomes.set(list), error: done, complete: done });
    this.goalService.list().subscribe({ next: (list) => this.allGoals.set(list), error: done, complete: done });
    // Level and medals of the challenges center (the summary also hands out the achievements already earned)
    this.challenges.summary().subscribe({ next: (s) => this.summary.set(s), error: () => {} });
    this.challenges.medals().subscribe({ next: (m) => this.medals.set(m), error: () => {} });
    this.notificationStore.preferences().subscribe({ next: (p) => this.notifyPrefs.set(p), error: () => this.notifyPrefs.set(null) });
    this.scrollToPreferences = this.route.snapshot.fragment === 'preferencias';
  }

  readonly segments = ['estudiante', 'trabajador', 'independiente'];
  readonly today = hoyLocal();
  readonly maxBirthdate = fechaNacimientoMaxima(); // people under EDAD_MINIMA cannot pick a date
  readonly minAge = EDAD_MINIMA;
  readonly profileError = signal<string | null>(null);
  readonly passwordError = signal<string | null>(null);
  readonly savingProfile = signal(false);
  readonly savingPassword = signal(false);

  readonly form = this.fb.nonNullable.group({
    nombreUsuario: ['', [Validators.required, Validators.maxLength(50)]],
    correoUsuario: ['', [Validators.required, Validators.email]],
    telefonoUsuario: ['', [Validators.required, Validators.pattern(/^9\d{8}$/)]],
    fechaNacimientoUsuario: ['', [Validators.required, edadMinimaValidator()]],
    segmentoUsuario: ['', Validators.required],
    saldoActualUsuario: [0, [Validators.required, Validators.min(0), maxDosDecimales]],
  });

  readonly passwordForm = this.fb.nonNullable.group({
    contrasenaActual: ['', Validators.required],
    contrasenaNueva: ['', [Validators.required, Validators.minLength(6)]],
  });

  // From "Choose which notifications to receive" (/profile#preferencias) the card at the end of the page is shown.
  // It waits for the statistics above: if it scrolled before, they would push the card out of view when they load.
  private scrollToPreferences = false;
  private readonly scrollWhenReady = effect(() => {
    if (this.scrollToPreferences && this.loaded() >= 3 && this.summary()) {
      this.scrollToPreferences = false;
      setTimeout(() => document.getElementById('preferencias')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  });

  constructor() {
    // When the user arrives from GET /usuarios/yo, the form is filled with their data
    effect(() => {
      const user = this.auth.user();
      if (user) {
        this.form.patchValue({ ...user, telefonoUsuario: String(user.telefonoUsuario) });
      }
    });
  }

  saveProfile(): void {
    const user = this.auth.user();
    this.profileError.set(null); // the message of a previous attempt no longer applies
    if (this.savingProfile()) return; // one request at a time (no double click)
    if (this.form.invalid || !user) {
      this.form.markAllAsTouched();
      return;
    }
    const values = this.form.getRawValue();
    const body = { ...user, ...values, telefonoUsuario: Number(values.telefonoUsuario) };
    this.savingProfile.set(true);
    const done = finalize(() => this.savingProfile.set(false));
    // The session token is tied to the email: after changing it the old token is no longer valid.
    // Instead of being sent to the login without explanation, the user is told why.
    const emailChanged = values.correoUsuario.trim().toLowerCase() !== (user.correoUsuario ?? '').trim().toLowerCase();
    if (emailChanged) {
      this.auth.updateProfile(body).pipe(done).subscribe({
        next: () => {
          this.snackBar.open(this.i18n.t('profile.emailChanged'), 'OK', { duration: 8000 });
          this.auth.logout();
        },
        error: (err) => this.profileError.set(mensajeErrorApi(err, this.i18n.t('form.error'))),
      });
      return;
    }
    this.auth
      .updateProfile(body)
      .pipe(switchMap(() => this.auth.loadCurrentUser()), done) // reload my data from the API
      .subscribe({
        next: () => this.snackBar.open(this.i18n.t('form.saved'), 'OK', { duration: 3000 }),
        error: (err) => this.profileError.set(mensajeErrorApi(err, this.i18n.t('form.error'))),
      });
  }

  changePassword(form?: FormGroupDirective): void {
    // The message of a previous attempt is removed first: it no longer applies to the new values
    this.passwordError.set(null);
    if (this.savingPassword()) return; // one request at a time (no double click)
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    const { contrasenaActual, contrasenaNueva } = this.passwordForm.getRawValue();
    this.savingPassword.set(true);
    this.auth
      .changePassword(contrasenaActual, contrasenaNueva)
      .pipe(finalize(() => this.savingPassword.set(false)))
      .subscribe({
        next: () => {
          // resetForm (not only reset): it also forgets that the form was submitted,
          // so the empty fields are not shown in red after a successful change
          if (form) form.resetForm();
          else this.passwordForm.reset();
          this.snackBar.open(this.i18n.t('form.saved'), 'OK', { duration: 3000 });
        },
        error: (err) => this.passwordError.set(mensajeErrorApi(err, this.i18n.t('form.error'))),
      });
  }

  // Danger zone: the dialog asks for the password and a typed word; when the API deletes the account,
  // the session is closed (the token would no longer work anyway)
  openDeleteAccount(): void {
    const me = this.auth.user();
    if (!me) return;
    const data: DatosEliminarCuenta = { idUsuario: me.idUsuario, correo: me.correoUsuario };
    this.dialog
      .open(EliminarCuentaDialog, { data, width: '480px', maxWidth: '95vw', autoFocus: 'first-tabbable' })
      .afterClosed()
      .pipe(filter((deleted) => deleted === true))
      .subscribe(() => {
        this.auth.logout();
        this.snackBar.open(this.i18n.t('deleteAccount.done'), 'OK', { duration: 6000 });
      });
  }
}

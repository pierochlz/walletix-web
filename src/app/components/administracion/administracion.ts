import { CurrencyPipe } from '@angular/common';
import { Component, computed, effect, inject, OnInit, signal, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { filter, switchMap } from 'rxjs';
import { UsuarioAdmin, contarAdmins, coincideUsuario, Rol } from '../../utils/administracion';
import { AdministracionService } from '../../services/administracion.service';
import { mensajeErrorApi } from '../../utils/error-api';
import { AutenticacionService } from '../../services/autenticacion.service';
import { IdiomaService } from '../../services/idioma.service';
import { TraducirPipe } from '../../i18n/traducir.pipe';
import { DatosConfirmacion, ConfirmarDialog } from '../compartido/confirmar-dialog';
import { Esqueleto } from '../compartido/esqueleto';

// Administration (only ADMIN, see adminGuard): list of users, change their role and delete accounts.
// The rules live in the API: it never leaves the system without an ADMIN and checks the ADMIN role
// on every call. The page only avoids touching your own account (you could lock yourself out).
@Component({
  selector: 'app-administracion',
  imports: [
    CurrencyPipe,
    MatTableModule,
    MatPaginatorModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    MatTooltipModule,
    TraducirPipe,
    Esqueleto,
  ],
  templateUrl: './administracion.html',
  styleUrl: './administracion.css',
})
export class Administracion implements OnInit {
  private service = inject(AdministracionService);
  private auth = inject(AutenticacionService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);
  readonly i18n = inject(IdiomaService);

  readonly columns = ['user', 'phone', 'segment', 'balance', 'points', 'role', 'actions'];
  readonly dataSource = new MatTableDataSource<UsuarioAdmin>([]);
  readonly users = signal<UsuarioAdmin[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly busyId = signal<number | null>(null); // row waiting for the API
  readonly query = signal('');
  readonly admins = computed(() => contarAdmins(this.users()));
  readonly myId = computed(() => this.auth.user()?.idUsuario ?? null);

  private paginator = viewChild(MatPaginator);

  constructor() {
    this.dataSource.filterPredicate = (user, query) => coincideUsuario(user, query);
    effect(() => (this.dataSource.paginator = this.paginator() ?? null));
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.service.users().subscribe({
      next: (users) => {
        this.users.set(users);
        this.dataSource.data = users;
        this.loading.set(false);
      },
      error: (err) => {
        this.loadError.set(mensajeErrorApi(err, this.i18n.t('admin.loadError')));
        this.loading.set(false);
      },
    });
  }

  search(event: Event): void {
    const text = (event.target as HTMLInputElement).value;
    this.query.set(text.trim());
    this.dataSource.filter = text.trim();
    this.dataSource.paginator?.firstPage();
  }

  // "estudiante" -> "Student"; an unknown value is shown as it is (never "segment.xyz")
  segmentLabel(segment: string): string {
    const key = `segment.${segment}`;
    const label = this.i18n.t(key);
    return label === key ? (segment ?? '') : label;
  }

  isMe(user: UsuarioAdmin): boolean {
    return user.idUsuario === this.myId();
  }

  // USUARIO -> ADMIN or ADMIN -> USUARIO, after confirming
  toggleRole(user: UsuarioAdmin): void {
    const toAdmin = user.role !== 'ADMIN';
    const name = user.nombreUsuario;
    const data: DatosConfirmacion = toAdmin
      ? {
          title: this.i18n.t('admin.confirmMakeTitle', { name }),
          text: this.i18n.t('admin.confirmMakeText'),
          confirm: this.i18n.t('admin.confirmMake'),
        }
      : {
          title: this.i18n.t('admin.confirmRemoveTitle', { name }),
          text: this.i18n.t('admin.confirmRemoveText'),
          confirm: this.i18n.t('admin.confirmRemove'),
        };
    const role: Rol = toAdmin ? 'ADMIN' : 'USUARIO';
    this.confirmThen(data, user, () => this.service.setRole(user.idUsuario, role));
  }

  deleteUser(user: UsuarioAdmin): void {
    this.confirmThen(
      {
        title: this.i18n.t('admin.confirmDeleteTitle', { name: user.nombreUsuario }),
        text: this.i18n.t('admin.confirmDeleteText', { email: user.correoUsuario }),
        confirm: this.i18n.t('admin.confirmDelete'),
      },
      user,
      () => this.service.deleteUser(user.idUsuario),
    );
  }

  // Opens the confirmation; if the admin accepts, calls the API and shows its answer
  private confirmThen(data: DatosConfirmacion, user: UsuarioAdmin, action: () => ReturnType<AdministracionService['deleteUser']>): void {
    this.dialog
      .open(ConfirmarDialog, { data, width: '440px', maxWidth: '95vw' })
      .afterClosed()
      .pipe(
        filter((ok) => ok === true),
        switchMap(() => {
          this.busyId.set(user.idUsuario);
          return action();
        }),
      )
      .subscribe({
        next: (message) => {
          this.busyId.set(null);
          this.snackBar.open(message || this.i18n.t('form.saved'), 'OK', { duration: 4000, panelClass: 'snack-success' });
          this.load();
        },
        error: (err) => {
          this.busyId.set(null);
          this.snackBar.open(mensajeErrorApi(err, this.i18n.t('form.error')), 'OK', { duration: 6000 });
        },
      });
  }
}

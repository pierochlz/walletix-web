import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { catchError, switchMap, throwError } from 'rxjs';
import { mensajeErrorApi } from '../../utils/error-api';
import { AutenticacionService } from '../../services/autenticacion.service';
import { IdiomaService } from '../../services/idioma.service';
import { TraducirPipe } from '../../i18n/traducir.pipe';

export interface DatosEliminarCuenta {
  idUsuario: number;
  correo: string;
}

// "Delete my account", like big sites do it (GitHub, Google): it says what will happen,
// asks for the password again (re-authentication) and for a typed word, so it is never an accidental click.
// Closes with true once the API deleted the account.
@Component({
  selector: 'app-eliminar-cuenta-dialog',
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatIconModule, TraducirPipe],
  template: `
    <h2 mat-dialog-title>{{ 'deleteAccount.title' | t }}</h2>
    <form [formGroup]="form" (ngSubmit)="confirm()" novalidate>
      <mat-dialog-content>
        <div class="warning" role="note">
          <mat-icon aria-hidden="true">warning</mat-icon>
          <div>
            <p>{{ 'deleteAccount.intro' | t }}</p>
            <ul>
              <li>{{ 'deleteAccount.point1' | t: { email: data.correo } }}</li>
              <li>{{ 'deleteAccount.point2' | t }}</li>
              <li>{{ 'deleteAccount.point3' | t }}</li>
            </ul>
          </div>
        </div>
        <mat-form-field appearance="outline" class="full">
          <mat-label>{{ 'deleteAccount.password' | t }}</mat-label>
          <input matInput type="password" formControlName="password" autocomplete="current-password" required />
          <mat-error>{{ 'form.required' | t }}</mat-error>
        </mat-form-field>
        <mat-form-field appearance="outline" class="full">
          <mat-label>{{ 'deleteAccount.typeLabel' | t: { word: word() } }}</mat-label>
          <input matInput formControlName="word" autocomplete="off" required />
        </mat-form-field>
        @if (error()) {
          <p class="api-error" role="alert">{{ error() }}</p>
        }
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close [disabled]="busy()">{{ 'form.cancel' | t }}</button>
        <button mat-flat-button class="danger" type="submit" [disabled]="!canDelete() || busy()">
          {{ (busy() ? 'deleteAccount.deleting' : 'deleteAccount.confirm') | t }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    .warning {
      display: flex;
      gap: 12px;
      margin-bottom: 16px;
      padding: 12px 16px;
      border-radius: 12px;
      background: var(--mat-sys-error-container);
      color: var(--mat-sys-on-error-container);
    }
    .warning p {
      margin: 0 0 4px;
      font-weight: 600;
    }
    .warning ul {
      margin: 0;
      padding-left: 18px;
    }
    .full {
      width: 100%;
    }
    /* Same red box as the error messages of the other forms */
    .api-error {
      margin: 0 0 8px;
      padding: 10px 12px;
      border-radius: 8px;
      background: var(--mat-sys-error-container);
      color: var(--mat-sys-on-error-container);
    }
  `,
})
export class EliminarCuentaDialog {
  readonly data = inject<DatosEliminarCuenta>(MAT_DIALOG_DATA);
  private ref = inject(MatDialogRef<EliminarCuentaDialog, boolean>);
  private auth = inject(AutenticacionService);
  private i18n = inject(IdiomaService);

  readonly form = inject(FormBuilder).nonNullable.group({
    password: ['', Validators.required],
    word: [''],
  });
  readonly word = computed(() => this.i18n.t('deleteAccount.word')); // ELIMINAR / DELETE
  private readonly values = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });
  // The button only turns on with a password and the exact word (capital letters or not)
  readonly canDelete = computed(
    () => !!this.values().password && (this.values().word ?? '').trim().toUpperCase() === this.word(),
  );
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);

  confirm(): void {
    if (!this.canDelete() || this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    const { password } = this.form.getRawValue();
    this.auth
      .verifyPassword(this.data.correo, password)
      .pipe(
        // A wrong password is reported as such (not as "could not delete")
        catchError((err: HttpErrorResponse) =>
          throwError(() => (err.status === 0 ? err : { wrongPassword: true })),
        ),
        switchMap(() => this.auth.deleteAccount(this.data.idUsuario)),
      )
      .subscribe({
        next: () => this.ref.close(true),
        error: (err) => {
          this.busy.set(false);
          this.error.set(
            err?.wrongPassword
              ? this.i18n.t('deleteAccount.wrongPassword')
              : mensajeErrorApi(err, this.i18n.t('form.error')),
          );
        },
      });
  }
}

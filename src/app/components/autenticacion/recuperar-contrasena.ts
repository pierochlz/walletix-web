import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { mensajeErrorApi } from '../../utils/error-api';
import { AutenticacionService } from '../../services/autenticacion.service';
import { IdiomaService } from '../../services/idioma.service';
import { TraducirPipe } from '../../i18n/traducir.pipe';
import { MarcoAutenticacion } from './marco-autenticacion';

// Both password fields must match
function samePasswords(group: AbstractControl): ValidationErrors | null {
  const nueva = group.get('contrasenaNueva')?.value;
  const repetida = group.get('repetida')?.value;
  return nueva && repetida && nueva !== repetida ? { mismatch: true } : null;
}

// "Forgot your password?" (US04), one thing at a time like big sites do:
// 1. email -> the API sends a 6-digit code   2. the code is verified
// 3. only then the new password is asked     4. done, go to sign in
@Component({
  selector: 'app-recuperar-contrasena',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    TraducirPipe,
    MarcoAutenticacion,
  ],
  template: `
    <app-marco-autenticacion>
      <mat-card appearance="outlined" class="auth-card">
        @switch (step()) {
          @case ('email') {
            <mat-card-header>
              <mat-card-title><h1>{{ 'forgot.title' | t }}</h1></mat-card-title>
              <mat-card-subtitle>{{ 'forgot.subtitle' | t }}</mat-card-subtitle>
            </mat-card-header>
            <form [formGroup]="emailForm" (ngSubmit)="sendCode()" novalidate>
              <mat-card-content>
                <mat-form-field appearance="outline">
                  <mat-label>{{ 'login.email' | t }}</mat-label>
                  <input matInput type="email" formControlName="correo" autocomplete="email" required />
                  <mat-icon matPrefix aria-hidden="true">mail</mat-icon>
                  <mat-error>{{ (emailForm.controls.correo.hasError('email') ? 'form.email' : 'form.required') | t }}</mat-error>
                </mat-form-field>
                @if (error()) {
                  <p class="api-error" role="alert">{{ error() }}</p>
                }
              </mat-card-content>
              @if (loading()) {
                <mat-progress-bar mode="indeterminate" [attr.aria-label]="'app.loading' | t" />
              }
              <mat-card-actions>
                <button mat-flat-button type="submit" class="full" [disabled]="loading()">{{ 'forgot.send' | t }}</button>
              </mat-card-actions>
            </form>
          }
          @case ('code') {
            <mat-card-header>
              <mat-card-title><h1>{{ 'forgot.title' | t }}</h1></mat-card-title>
              <mat-card-subtitle>{{ 'forgot.codeSubtitle' | t: { email: email() } }}</mat-card-subtitle>
            </mat-card-header>
            <form [formGroup]="codeForm" (ngSubmit)="verifyCode()" novalidate>
              <mat-card-content>
                @if (info()) {
                  <p class="info" role="status">{{ info() }}</p>
                }
                <mat-form-field appearance="outline">
                  <mat-label>{{ 'forgot.code' | t }}</mat-label>
                  <input matInput formControlName="codigo" inputmode="numeric" maxlength="6"
                         autocomplete="one-time-code" required />
                  <mat-icon matPrefix aria-hidden="true">pin</mat-icon>
                  <mat-error>{{ (codeForm.controls.codigo.hasError('pattern') ? 'forgot.codeFormat' : 'form.required') | t }}</mat-error>
                </mat-form-field>
                @if (error()) {
                  <p class="api-error" role="alert">{{ error() }}</p>
                }
              </mat-card-content>
              @if (loading()) {
                <mat-progress-bar mode="indeterminate" [attr.aria-label]="'app.loading' | t" />
              }
              <mat-card-actions class="stack">
                <button mat-flat-button type="submit" class="full" [disabled]="loading()">{{ 'forgot.verify' | t }}</button>
                <button mat-button type="button" class="full" [disabled]="loading()" (click)="resend()">{{ 'forgot.resend' | t }}</button>
                <button mat-button type="button" class="full" [disabled]="loading()" (click)="changeEmail()">{{ 'forgot.changeEmail' | t }}</button>
              </mat-card-actions>
            </form>
          }
          @case ('password') {
            <mat-card-header>
              <mat-card-title><h1>{{ 'forgot.title' | t }}</h1></mat-card-title>
              <mat-card-subtitle>{{ 'forgot.passwordSubtitle' | t }}</mat-card-subtitle>
            </mat-card-header>
            <form [formGroup]="passwordForm" (ngSubmit)="reset()" novalidate>
              <mat-card-content>
                <mat-form-field appearance="outline">
                  <mat-label>{{ 'forgot.newPassword' | t }}</mat-label>
                  <input matInput type="password" formControlName="contrasenaNueva" autocomplete="new-password" required />
                  <mat-icon matPrefix aria-hidden="true">lock</mat-icon>
                  <mat-error>{{ (passwordForm.controls.contrasenaNueva.hasError('minlength') ? 'forgot.minLength' : 'form.required') | t }}</mat-error>
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>{{ 'forgot.confirmPassword' | t }}</mat-label>
                  <input matInput type="password" formControlName="repetida" autocomplete="new-password" required />
                  <mat-icon matPrefix aria-hidden="true">lock</mat-icon>
                  <mat-error>{{ 'form.required' | t }}</mat-error>
                </mat-form-field>
                @if (passwordForm.hasError('mismatch') && passwordForm.controls.repetida.touched) {
                  <p class="api-error" role="alert">{{ 'forgot.mismatch' | t }}</p>
                }
                @if (error()) {
                  <p class="api-error" role="alert">{{ error() }}</p>
                }
              </mat-card-content>
              @if (loading()) {
                <mat-progress-bar mode="indeterminate" [attr.aria-label]="'app.loading' | t" />
              }
              <mat-card-actions>
                <button mat-flat-button type="submit" class="full" [disabled]="loading()">{{ 'forgot.reset' | t }}</button>
              </mat-card-actions>
            </form>
          }
          @case ('done') {
            <mat-card-header>
              <mat-card-title><h1>{{ 'forgot.doneTitle' | t }}</h1></mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <p class="info" role="status">{{ 'forgot.done' | t }}</p>
            </mat-card-content>
            <mat-card-actions>
              <a mat-flat-button class="full" routerLink="/login">{{ 'forgot.goLogin' | t }}</a>
            </mat-card-actions>
          }
        }
        @if (step() !== 'done') {
          <p class="switch"><a routerLink="/login">{{ 'forgot.backLogin' | t }}</a></p>
        }
      </mat-card>
    </app-marco-autenticacion>
  `,
  styleUrl: './autenticacion.css',
  styles: `
    .info {
      margin: 0 0 12px;
      padding: 10px 12px;
      border-radius: 8px;
      background: var(--mat-sys-secondary-container);
      color: var(--mat-sys-on-secondary-container);
    }
    .stack {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
  `,
})
export class RecuperarContrasena {
  private fb = inject(FormBuilder);
  private auth = inject(AutenticacionService);
  private i18n = inject(IdiomaService);

  readonly step = signal<'email' | 'code' | 'password' | 'done'>('email');
  readonly email = signal('');
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly info = signal<string | null>(null);

  readonly emailForm = this.fb.nonNullable.group({
    correo: ['', [Validators.required, Validators.email]],
  });

  readonly codeForm = this.fb.nonNullable.group({
    codigo: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  readonly passwordForm = this.fb.nonNullable.group(
    {
      contrasenaNueva: ['', [Validators.required, Validators.minLength(6)]],
      repetida: ['', Validators.required],
    },
    { validators: samePasswords },
  );

  private fail(err: unknown): void {
    this.error.set(mensajeErrorApi(err, this.i18n.t('app.connectionError')));
  }

  sendCode(): void {
    this.error.set(null);
    if (this.loading()) return;
    if (this.emailForm.invalid) {
      this.emailForm.markAllAsTouched();
      return;
    }
    const correo = this.emailForm.getRawValue().correo.trim();
    this.loading.set(true);
    this.auth
      .requestPasswordReset(correo)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (mensaje) => {
          this.email.set(correo);
          this.info.set(mensaje);
          this.step.set('code');
        },
        error: (err) => this.fail(err),
      });
  }

  resend(): void {
    this.error.set(null);
    if (this.loading()) return;
    this.loading.set(true);
    this.auth
      .requestPasswordReset(this.email())
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: () => this.info.set(this.i18n.t('forgot.resent')),
        error: (err) => this.fail(err),
      });
  }

  changeEmail(): void {
    this.error.set(null);
    this.info.set(null);
    this.codeForm.reset();
    this.step.set('email');
  }

  verifyCode(): void {
    this.error.set(null);
    if (this.loading()) return;
    if (this.codeForm.invalid) {
      this.codeForm.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.auth
      .verifyResetCode(this.email(), this.codeForm.getRawValue().codigo)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: () => {
          this.info.set(null);
          this.step.set('password');
        },
        error: (err) => this.fail(err),
      });
  }

  reset(): void {
    this.error.set(null);
    if (this.loading()) return;
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.auth
      .resetPassword(this.email(), this.codeForm.getRawValue().codigo, this.passwordForm.getRawValue().contrasenaNueva)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: () => this.step.set('done'),
        error: (err) => {
          this.fail(err);
          // The code expired or ran out of attempts meanwhile: back to the code step to ask for a new one
          if (err instanceof HttpErrorResponse && err.status === 400) {
            this.codeForm.reset();
            this.step.set('code');
          }
        },
      });
  }
}

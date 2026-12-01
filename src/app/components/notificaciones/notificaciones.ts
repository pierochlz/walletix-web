import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { filter, switchMap } from 'rxjs';
import { mensajeErrorApi } from '../../utils/error-api';
import { IdiomaService } from '../../services/idioma.service';
import { TraducirPipe } from '../../i18n/traducir.pipe';
import { Notificacion } from '../../models/notificacion';
import { NotificacionStore } from '../../services/notificacion.store';
import { filtrarNotificaciones, FiltroNotificacion, iconoNotificacion, tiempoRelativo } from '../../utils/notificaciones';
import { ConfirmarDialog } from '../compartido/confirmar-dialog';
import { Esqueleto } from '../compartido/esqueleto';

// US22: panel with all the notifications · US23: tabs All / Unread / Read · US24: mark as read / unread
@Component({
  selector: 'app-notificaciones',
  imports: [RouterLink, MatButtonModule, MatButtonToggleModule, MatIconModule, MatProgressBarModule, MatTooltipModule, DatePipe, TraducirPipe, Esqueleto],
  templateUrl: './notificaciones.html',
  styleUrl: './notificaciones.css',
})
export class Notificaciones implements OnInit {
  readonly store = inject(NotificacionStore);
  readonly i18n = inject(IdiomaService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);

  readonly filter = signal<FiltroNotificacion>('all');
  readonly filters: FiltroNotificacion[] = ['all', 'unread', 'read'];
  readonly visible = computed(() => filtrarNotificaciones(this.store.mine(), this.filter()));
  readonly iconOf = iconoNotificacion;

  ngOnInit(): void {
    this.store.refresh();
  }

  ago(date: string | null): string {
    return tiempoRelativo(date, this.i18n.locale());
  }

  toggleRead(notification: Notificacion): void {
    this.store.setRead(notification, !notification.estadoNotificacion).subscribe({
      error: (err) => this.showError(err),
    });
  }

  markAll(): void {
    this.store.markAllAsRead().subscribe({
      next: () => this.snackBar.open(this.i18n.t('notifications.allRead'), 'OK', { duration: 3000 }),
      error: (err) => this.showError(err),
    });
  }

  remove(notification: Notificacion): void {
    this.dialog
      .open(ConfirmarDialog, { width: '420px', maxWidth: '95vw' })
      .afterClosed()
      .pipe(
        filter((confirmed) => confirmed === true),
        switchMap(() => this.store.remove(notification)),
      )
      .subscribe({
        next: () => this.snackBar.open(this.i18n.t('form.deleted'), 'OK', { duration: 3000 }),
        error: (err) => this.showError(err),
      });
  }

  private showError(err: unknown): void {
    this.snackBar.open(mensajeErrorApi(err, this.i18n.t('form.error')), 'OK', { duration: 5000 });
  }
}

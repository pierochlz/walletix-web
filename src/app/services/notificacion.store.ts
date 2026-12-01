import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AutenticacionService } from './autenticacion.service';
import { Notificacion, PreferenciasNotificacion } from '../models/notificacion';
import { contarPorFiltro } from '../utils/notificaciones';
import { soloPropios } from '../utils/propiedad';

// Notifications of the logged-in user, shared by the bell of the toolbar and the notifications page.
// They are signals: when one is marked as read, the bell counter changes at the same time.
@Injectable({ providedIn: 'root' })
export class NotificacionStore {
  private http = inject(HttpClient);
  private auth = inject(AutenticacionService);
  private url = `${environment.apiUrl}/notificaciones`;

  private readonly all = signal<Notificacion[]>([]);
  readonly loaded = signal(false);
  readonly error = signal(false);

  // An ADMIN receives everyone's notifications: the panel only shows mine
  readonly mine = computed(() => soloPropios(this.all(), this.auth.user()?.idUsuario));
  readonly counts = computed(() => contarPorFiltro(this.mine()));
  readonly unreadCount = computed(() => this.counts().unread);

  // GET /notificaciones (the API returns them from the newest to the oldest)
  refresh(): void {
    this.http.get<Notificacion[]>(this.url).subscribe({
      next: (list) => {
        this.all.set(list);
        this.loaded.set(true);
        this.error.set(false);
      },
      error: () => {
        this.loaded.set(true);
        this.error.set(true);
      },
    });
  }

  // US24: PUT /notificaciones/{id}/leida?leida=true|false
  setRead(notification: Notificacion, read: boolean): Observable<Notificacion> {
    return this.http
      .put<Notificacion>(`${this.url}/${notification.idNotificacion}/leida`, null, { params: { leida: read } })
      .pipe(tap((updated) => this.replace(updated)));
  }

  // US24: PUT /notificaciones/leer-todas
  markAllAsRead(): Observable<{ marcadas: number }> {
    return this.http
      .put<{ marcadas: number }>(`${this.url}/leer-todas`, null)
      .pipe(tap(() => this.all.update((list) => list.map((n) => ({ ...n, estadoNotificacion: true })))));
  }

  // US25: which automatic notifications the user wants to receive
  preferences(): Observable<PreferenciasNotificacion> {
    return this.http.get<PreferenciasNotificacion>(`${this.url}/preferencias`);
  }

  savePreferences(preferences: PreferenciasNotificacion): Observable<PreferenciasNotificacion> {
    return this.http.put<PreferenciasNotificacion>(`${this.url}/preferencias`, preferences);
  }

  remove(notification: Notificacion): Observable<string> {
    return this.http
      .delete(`${this.url}/${notification.idNotificacion}`, { responseType: 'text' })
      .pipe(tap(() => this.all.update((list) => list.filter((n) => n.idNotificacion !== notification.idNotificacion))));
  }

  private replace(updated: Notificacion): void {
    this.all.update((list) => list.map((n) => (n.idNotificacion === updated.idNotificacion ? updated : n)));
  }
}

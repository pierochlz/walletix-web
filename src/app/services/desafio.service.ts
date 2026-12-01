import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { DesafioDisponible, ResumenDesafios, Medalla, Participacion, DesafioPersonal, ResultadoProgreso } from '../models/desafio';

// Calls to /retos (Centro de Retos y Logros). Everything is of the logged-in user (the API reads the token).
@Injectable({ providedIn: 'root' })
export class DesafioService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/retos`;

  summary(): Observable<ResumenDesafios> {
    return this.http.get<ResumenDesafios>(`${this.url}/resumen`);
  }

  available(): Observable<DesafioDisponible[]> {
    return this.http.get<DesafioDisponible[]>(`${this.url}/disponibles`);
  }

  medals(): Observable<Medalla[]> {
    return this.http.get<Medalla[]>(`${this.url}/medallas`);
  }

  join(idDesafio: number): Observable<Participacion> {
    return this.http.post<Participacion>(`${this.url}/${idDesafio}/unirme`, null);
  }

  registerProgress(idUsuarioDesafio: number): Observable<ResultadoProgreso> {
    return this.http.post<ResultadoProgreso>(`${this.url}/participaciones/${idUsuarioDesafio}/progreso`, null);
  }

  abandon(idUsuarioDesafio: number): Observable<Participacion> {
    return this.http.put<Participacion>(`${this.url}/participaciones/${idUsuarioDesafio}/abandonar`, null);
  }

  createPersonal(challenge: DesafioPersonal): Observable<Participacion> {
    return this.http.post<Participacion>(`${this.url}/personal`, challenge);
  }
}

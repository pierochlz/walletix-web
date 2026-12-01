import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ResultadoFavorito, DetalleMicroleccion, Microleccion, ResultadoQuiz } from '../models/microleccion';

// Calls to /aprende (Learn section, US31-US35). Everything is of the logged-in user (the API reads the token).
@Injectable({ providedIn: 'root' })
export class MicroleccionService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/aprende`;

  // US31 + US32 + US33: the search is done by the API (it also looks inside the content of the lessons)
  list(search = ''): Observable<Microleccion[]> {
    const params = search.trim() ? new HttpParams().set('buscar', search.trim()) : undefined;
    return this.http.get<Microleccion[]>(this.url, { params });
  }

  // US34 (403 with the unlock condition if it is locked, US33)
  open(id: number): Observable<DetalleMicroleccion> {
    return this.http.get<DetalleMicroleccion>(`${this.url}/${id}`);
  }

  // "Tip de 30 segundos" of the day (null when there are no tips)
  tipOfTheDay(): Observable<DetalleMicroleccion | null> {
    return this.http.get<DetalleMicroleccion | null>(`${this.url}/tip-del-dia`);
  }

  // US35: idPregunta -> chosen letter
  sendQuiz(id: number, respuestas: Record<number, string>): Observable<ResultadoQuiz> {
    return this.http.post<ResultadoQuiz>(`${this.url}/${id}/quiz`, { respuestas });
  }

  // US32: each call adds or removes the favorite
  toggleFavorite(id: number): Observable<ResultadoFavorito> {
    return this.http.put<ResultadoFavorito>(`${this.url}/${id}/favorito`, null);
  }
}

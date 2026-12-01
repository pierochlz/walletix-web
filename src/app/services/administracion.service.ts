import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { UsuarioAdmin, Rol, FilaRol, conRoles } from '../utils/administracion';
import { Usuario } from '../models/usuario';

// Calls of the administration page. All of them are "only ADMIN" in the API (@PreAuthorize):
// even if someone opened the page without being ADMIN, the API would answer 403.
@Injectable({ providedIn: 'root' })
export class AdministracionService {
  private http = inject(HttpClient);
  private api = environment.apiUrl;

  // GET /usuarios (active users) + GET /roles, joined in one list
  users(): Observable<UsuarioAdmin[]> {
    return forkJoin({
      users: this.http.get<Usuario[]>(`${this.api}/usuarios`),
      roles: this.http.get<FilaRol[]>(`${this.api}/roles`),
    }).pipe(map(({ users, roles }) => conRoles(users, roles)));
  }

  // PUT /roles/actualiza: the user keeps only the new role (the API does not allow removing the last ADMIN)
  setRole(idUsuario: number, rol: Rol): Observable<string> {
    return this.http.put(`${this.api}/roles/actualiza`, { idUsuario, rol }, { responseType: 'text' });
  }

  // DELETE /usuarios/{id}: logical delete of the account and of all its data (the API does not allow
  // deleting the last ADMIN)
  deleteUser(idUsuario: number): Observable<string> {
    return this.http.delete(`${this.api}/usuarios/${idUsuario}`, { responseType: 'text' });
  }
}

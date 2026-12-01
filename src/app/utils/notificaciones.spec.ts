import { Notificacion } from '../models/notificacion';
import { contarPorFiltro, filtrarNotificaciones, iconoNotificacion, tiempoRelativo } from './notificaciones';

const notification = (id: number, read: boolean, tipo = 'alerta'): Notificacion => ({
  idNotificacion: id,
  idUsuario: 1,
  titulo: `N${id}`,
  tipo,
  mensaje: 'test',
  estadoNotificacion: read,
  fechaNotificacion: null,
});

describe('notifications panel', () => {
  const list = [notification(1, false), notification(2, true), notification(3, false)];

  it('US23: counts all, unread and read notifications', () => {
    expect(contarPorFiltro(list)).toEqual({ all: 3, unread: 2, read: 1 });
  });

  it('US23: filters by tab', () => {
    expect(filtrarNotificaciones(list, 'unread').map((n) => n.idNotificacion)).toEqual([1, 3]);
    expect(filtrarNotificaciones(list, 'read').map((n) => n.idNotificacion)).toEqual([2]);
    expect(filtrarNotificaciones(list, 'all').length).toBe(3);
  });

  it('shows how long ago it arrived, in the user language', () => {
    const now = new Date(2026, 10, 24, 18, 0, 0);
    expect(tiempoRelativo('2026-11-24T17:55:00', 'es-419', now)).toBe('hace 5 minutos');
    expect(tiempoRelativo('2026-11-23T18:00:00', 'en-US', now)).toBe('yesterday');
    expect(tiempoRelativo(null, 'es-419', now)).toBe(''); // old notifications have no date
  });

  it('uses an icon for each type', () => {
    expect(iconoNotificacion('alerta')).toBe('warning');
    expect(iconoNotificacion('otro')).toBe('notifications');
  });
});

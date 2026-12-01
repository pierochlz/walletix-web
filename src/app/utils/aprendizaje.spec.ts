import { todasRespondidas, categoriasDe, claveCategoria, claveEtiquetaCategoria, filtrarMicrolecciones, iconoAprender, parrafos, marcarFavorito } from './aprendizaje';
import { Microleccion } from '../models/microleccion';

const item = (id: number, tipo: string, categoria: string, extra: Partial<Microleccion> = {}): Microleccion => ({
  idMicroleccion: id, titulo: 'T' + id, descripcion: '', categoria, tipo, minutosLectura: 1, preguntas: 0,
  puntosRecompensa: 0, bloqueado: false, condicion: null, favorito: false, aprobado: false, mejorPuntaje: null, ...extra,
});

describe('learn section', () => {
  const items = [
    item(1, 'leccion', 'Ahorro'),
    item(2, 'tip', 'ahorro', { favorito: true }),
    item(3, 'leccion', 'Inversión'),
    item(4, 'tip', 'Criptos'),
  ];

  it('treats the same category with or without accents and capitals as one', () => {
    expect(claveCategoria('Inversión')).toBe('inversion');
    expect(categoriasDe(items)).toEqual(['Ahorro', 'Criptos', 'Inversión']);
    expect(claveEtiquetaCategoria('Inversión')).toBe('learn.category.inversion');
    expect(claveEtiquetaCategoria('Criptos')).toBeNull();
  });

  it('filters by tab and category (US31, US32)', () => {
    expect(filtrarMicrolecciones(items, 'all', 'AHORRO').map((i) => i.idMicroleccion)).toEqual([1, 2]);
    expect(filtrarMicrolecciones(items, 'lessons', null).map((i) => i.idMicroleccion)).toEqual([1, 3]);
    expect(filtrarMicrolecciones(items, 'tips', null).map((i) => i.idMicroleccion)).toEqual([2, 4]);
    expect(filtrarMicrolecciones(items, 'favorites', null).map((i) => i.idMicroleccion)).toEqual([2]);
  });

  it('waits for every answer before sending the quiz (US35)', () => {
    const questions = [
      { idPregunta: 7, enunciado: '?', opciones: [] },
      { idPregunta: 8, enunciado: '?', opciones: [] },
    ];
    expect(todasRespondidas(questions, { 7: 'a' })).toBe(false);
    expect(todasRespondidas(questions, { 7: 'a', 8: 'b' })).toBe(true);
    expect(todasRespondidas([], {})).toBe(false);
  });

  it('splits the content in paragraphs and updates favorites at once', () => {
    expect(parrafos('Uno.\n\nDos\nsigue.\n\n  \n')).toEqual(['Uno.', 'Dos\nsigue.']);
    expect(marcarFavorito(items, 1, true)[0].favorito).toBe(true);
    expect(iconoAprender({ tipo: 'leccion', bloqueado: true })).toBe('lock');
    expect(iconoAprender({ tipo: 'tip', bloqueado: false })).toBe('lightbulb');
  });
});

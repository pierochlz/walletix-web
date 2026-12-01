import { Microleccion, PreguntaQuiz } from '../models/microleccion';

// Pure helpers of the Learn section (easy to unit test)

export type PestanaAprender = 'all' | 'lessons' | 'tips' | 'favorites';

// "Inversión" -> "inversion": the same category with or without accents / capitals
export function claveCategoria(category: string | null | undefined): string {
  return (category ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .trim()
    .toLowerCase();
}

// Known categories have a translated name; any other one keeps the name the admin wrote
const KNOWN = ['ahorro', 'presupuesto', 'credito', 'deudas', 'inversion', 'habitos'];
export function claveEtiquetaCategoria(category: string): string | null {
  const key = claveCategoria(category);
  return KNOWN.includes(key) ? 'learn.category.' + key : null;
}

// Categories that have content, without repeating "Ahorro" and "ahorro"
export function categoriasDe(items: Microleccion[]): string[] {
  const seen = new Map<string, string>();
  for (const item of items) {
    const key = claveCategoria(item.categoria);
    if (key && !seen.has(key)) seen.set(key, item.categoria);
  }
  return [...seen.values()].sort((a, b) => claveCategoria(a).localeCompare(claveCategoria(b)));
}

export function filtrarMicrolecciones(items: Microleccion[], tab: PestanaAprender, category: string | null): Microleccion[] {
  return items.filter((item) => {
    if (category && claveCategoria(item.categoria) !== claveCategoria(category)) return false;
    if (tab === 'lessons') return item.tipo === 'leccion';
    if (tab === 'tips') return item.tipo === 'tip';
    if (tab === 'favorites') return item.favorito;
    return true;
  });
}

// US35: "Given que respondo TODAS las preguntas del quiz" -> the send button waits for every answer
export function todasRespondidas(questions: PreguntaQuiz[], answers: Record<number, string>): boolean {
  return questions.length > 0 && questions.every((q) => !!answers[q.idPregunta]);
}

// The content is plain text: a blank line starts a new paragraph
export function parrafos(content: string | null | undefined): string[] {
  return (content ?? '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
}

// After a favorite toggle the list changes at once
export function marcarFavorito(items: Microleccion[], id: number, favorite: boolean): Microleccion[] {
  return items.map((item) => (item.idMicroleccion === id ? { ...item, favorito: favorite } : item));
}

export function iconoAprender(item: Pick<Microleccion, 'tipo' | 'bloqueado'>): string {
  if (item.bloqueado) return 'lock';
  return item.tipo === 'tip' ? 'lightbulb' : 'menu_book';
}

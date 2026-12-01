import { ResumenDesafios, Medalla, Participacion, ResultadoProgreso } from '../models/desafio';
import { Gasto } from '../models/gasto';

// Pure logic of the challenges center (no Angular), so it can be unit tested.

// Types of challenge (same keys as the API) and their icon
export const TIPOS_DESAFIO = ['sin_delivery', 'sin_gastos_hormiga', 'sin_compras_impulsivas', 'transporte_inteligente', 'ahorro_libre'];

export function iconoDesafio(type: string | null | undefined): string {
  switch (type) {
    case 'sin_delivery':
      return 'delivery_dining';
    case 'sin_gastos_hormiga':
      return 'bug_report';
    case 'sin_compras_impulsivas':
      return 'shopping_bag';
    case 'transporte_inteligente':
      return 'directions_bus';
    case 'ahorro_libre':
      return 'savings';
    default:
      return 'flag';
  }
}

// Percentage of the XP bar inside the current level ("130 / 250 XP")
export function progresoNivel(summary: Pick<ResumenDesafios, 'xp' | 'xpInicioNivel' | 'xpSiguienteNivel'>): number {
  if (summary.xpSiguienteNivel === null) return 100; // last level
  const range = summary.xpSiguienteNivel - summary.xpInicioNivel;
  return Math.max(0, Math.min(100, Math.round(((summary.xp - summary.xpInicioNivel) / range) * 100)));
}

// Percentage of a locked medal ("4 / 7")
export function progresoMedalla(medal: Medalla): number | null {
  if (medal.avanceActual === null || medal.avanceMeta === null || medal.avanceMeta === 0) return null;
  return Math.min(100, Math.round((medal.avanceActual / medal.avanceMeta) * 100));
}

// US30: text shared on social networks (the landing page explains Walletix)
export const URL_COMPARTIR = 'https://pierochlz.github.io/walletix-landing/';

export function textoCompartir(medalName: string, lang: 'es' | 'en'): string {
  return lang === 'es'
    ? `¡Desbloqueé la medalla «${medalName}» en Walletix! 🏅 Ahorro con retos y aprendo finanzas.`
    : `I unlocked the "${medalName}" medal on Walletix! 🏅 I save with challenges and learn about money.`;
}

// Links to share in each social network
export function enlacesCompartir(text: string, url: string = URL_COMPARTIR): { network: string; icon: string; href: string }[] {
  const t = encodeURIComponent(text);
  const u = encodeURIComponent(url);
  return [
    { network: 'WhatsApp', icon: 'chat', href: `https://wa.me/?text=${t}%20${u}` },
    { network: 'X', icon: 'alternate_email', href: `https://twitter.com/intent/tweet?text=${t}&url=${u}` },
    { network: 'Facebook', icon: 'thumb_up', href: `https://www.facebook.com/sharer/sharer.php?u=${u}&quote=${t}` },
  ];
}

// ---- Instant updates: the screen changes with the API answer, without waiting for the full reload ----
// (in production the full reload takes a few seconds; the rest of the data is refreshed in the background)

// After "Register today's progress"
export function aplicarProgreso(summary: ResumenDesafios, idUsuarioDesafio: number, result: ResultadoProgreso): ResumenDesafios {
  const current = summary.activos.find((p) => p.idUsuarioDesafio === idUsuarioDesafio);
  if (!current) return summary;
  const updated: Participacion = {
    ...current,
    diaActual: result.diaActual,
    porcentaje: Math.min(100, Math.round((result.diaActual / result.duracionDias) * 100)),
    ahorroEstimado: Math.round(((current.montoObjetivo * Math.min(result.diaActual, result.duracionDias)) / result.duracionDias) * 100) / 100,
    registradoHoy: true,
    estadoDesafio: result.completado ? 'COMPLETADO' : current.estadoDesafio,
  };
  const others = summary.activos.filter((p) => p.idUsuarioDesafio !== idUsuarioDesafio);
  return {
    ...summary,
    xp: summary.xp + result.xpGanado + result.puntosRecompensa,
    activos: result.completado ? others : summary.activos.map((p) => (p.idUsuarioDesafio === idUsuarioDesafio ? updated : p)),
    historial: result.completado ? [updated, ...summary.historial] : summary.historial,
    retosSuperados: summary.retosSuperados + (result.completado ? 1 : 0),
    dineroBlindado: summary.dineroBlindado + (result.completado ? current.montoObjetivo : 0),
  };
}

// After joining a challenge or creating a personal one
export function agregarActivo(summary: ResumenDesafios, participation: Participacion): ResumenDesafios {
  return { ...summary, activos: [participation, ...summary.activos], retosTotales: summary.retosTotales + 1 };
}

// After abandoning: the challenge goes to the history
export function moverAHistorial(summary: ResumenDesafios, participation: Participacion): ResumenDesafios {
  return {
    ...summary,
    activos: summary.activos.filter((p) => p.idUsuarioDesafio !== participation.idUsuarioDesafio),
    historial: [participation, ...summary.historial],
  };
}

// ---- Challenges verified with the registered expenses ----
// The API checks these types with the expenses: an expense that breaks the challenge makes that day not count.
// "No impulse purchases" and "Free saving" cannot be detected with data, so they stay honor-based.
const VERIFIED_TYPES = ['sin_delivery', 'sin_gastos_hormiga', 'transporte_inteligente'];

export function claveVerificacion(type: string | null | undefined): string {
  return type && VERIFIED_TYPES.includes(type) ? 'challenges.verified.' + type : 'challenges.honor';
}

// Presupuesto alert and challenge warning of a saved expense, in one message
export function avisosGasto(expense: Gasto | null | undefined): string | null {
  const warnings = [expense?.alertaPresupuesto, expense?.avisoReto].filter((w): w is string => !!w);
  return warnings.length ? warnings.join(' · ') : null;
}

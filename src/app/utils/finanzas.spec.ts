import { sumarMeses, calcularPromedio, evolucionSaldo, porCategoria, esGastoHormiga, ultimosMeses, flujosMensuales, rangoMeses, errorRango } from './finanzas';
import { Gasto } from '../models/gasto';
import { Ingreso } from '../models/ingreso';

const expense = (fecha: string, monto: number, idCategoria = 1, fijo = false): Gasto =>
  ({ idGasto: 0, idUsuario: 1, idCategoria, idComerciante: 1, descripcionGasto: 'x', montoGasto: monto, fechaGasto: fecha, metodoPagoGasto: 'efectivo', fijoGasto: fijo }) as Gasto;
const income = (fecha: string, monto: number, idCategoria = 5): Ingreso => ({ idIngreso: 0, idUsuario: 1, idCategoria, monto, fecha }) as unknown as Ingreso;

describe('dashboard calculations', () => {
  it('moves between months and builds ranges (US09)', () => {
    expect(sumarMeses('2026-01', -1)).toBe('2025-12');
    expect(sumarMeses('2026-11', 2)).toBe('2027-01');
    expect(ultimosMeses('2026-02', 3)).toEqual(['2025-12', '2026-01', '2026-02']);
    expect(rangoMeses('2026-10', '2026-12')).toEqual(['2026-10', '2026-11', '2026-12']);
    expect(rangoMeses('2026-12', '2026-10')).toEqual([]);
  });

  it('validates the month range (US09 unhappy path)', () => {
    expect(errorRango('2026-12', '2026-10', '2026-11')).toBe('dashboard.rangeReversed');
    expect(errorRango('2026-09', '2027-01', '2026-11')).toBe('dashboard.rangeFuture');
    expect(errorRango('', '2026-10', '2026-11')).toBe('dashboard.rangeRequired');
    expect(errorRango('2023-01', '2026-11', '2026-11')).toBe('dashboard.rangeTooLong');
    expect(errorRango('2026-09', '2026-11', '2026-11')).toBeNull();
  });

  it('adds income and expenses per month and their averages (US09)', () => {
    const flows = flujosMensuales([expense('2026-10-05', 100), expense('2026-11-01', 40.5)], [income('2026-10-01', 1500)], ['2026-10', '2026-11']);
    expect(flows).toEqual([
      { month: '2026-10', income: 1500, expense: 100, net: 1400 },
      { month: '2026-11', income: 0, expense: 40.5, net: -40.5 },
    ]);
    expect(calcularPromedio(flows.map((f) => f.expense))).toBe(70.25);
    expect(calcularPromedio([])).toBe(0);
  });

  it('rebuilds the balance at the end of each month from today\'s balance (US07)', () => {
    // Today: S/ 1,359.50. In November +0 income and -40.50; in October +1,500 and -100
    const evolution = evolucionSaldo(1359.5, [expense('2026-10-05', 100), expense('2026-11-01', 40.5)], [income('2026-10-01', 1500)], ['2026-09', '2026-10', '2026-11']);
    expect(evolution).toEqual([
      { month: '2026-09', balance: 0 },
      { month: '2026-10', balance: 1400 },
      { month: '2026-11', balance: 1359.5 },
    ]);
  });

  it('detects ant expenses with the same rule as the API (US06)', () => {
    expect(esGastoHormiga(expense('2026-11-01', 3.5), 'Comida')).toBe(true);
    expect(esGastoHormiga(expense('2026-11-01', 10), 'Comida')).toBe(false);
    expect(esGastoHormiga(expense('2026-11-01', 9.9, 1, true), 'Entretenimiento')).toBe(false);
    expect(esGastoHormiga(expense('2026-11-01', 3), 'Transporte')).toBe(false);
  });

  it('splits by category with percentages and groups the small ones (US10)', () => {
    const names = new Map([
      [1, { name: 'Comida', color: '#16a34a' }],
      [2, { name: 'Transporte' }],
    ]);
    const slices = porCategoria(
      [
        { idCategoria: 1, amount: 75 },
        { idCategoria: 2, amount: 25 },
      ],
      names,
      'Otros',
    );
    expect(slices.map((s) => [s.label, s.value, s.percent])).toEqual([
      ['Comida', 75, 75],
      ['Transporte', 25, 25],
    ]);
    expect(slices[0].color).toBe('#16a34a');
    expect(porCategoria([], names, 'Otros')).toEqual([]);
    const many = porCategoria([1, 2, 3, 4].map((id) => ({ idCategoria: id, amount: 10 })), new Map(), 'Otros', 3);
    expect(many.map((s) => s.label)).toEqual(['—', '—', 'Otros']);
    expect(many[2].value).toBe(20);
  });
});

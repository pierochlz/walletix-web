import { Gasto } from '../models/gasto';
import { Ingreso } from '../models/ingreso';
import { MetaAhorro } from '../models/meta-ahorro';
import { edadEn, diasAntes, estadisticasFinancieras, iniciales, habitosGasto, calcularRacha } from './estadisticas-perfil';

const expense = (fecha: string, monto: number, idCategoria = 1, metodo = 'yape', fijo = false): Gasto =>
  ({ idGasto: 0, idUsuario: 1, idCategoria, idComerciante: 1, descripcionGasto: 'x', montoGasto: monto, fechaGasto: fecha, metodoPagoGasto: metodo, fijoGasto: fijo }) as Gasto;
const income = (fecha: string, monto: number): Ingreso => ({ idIngreso: 0, idUsuario: 1, idCategoria: 5, monto, fecha }) as unknown as Ingreso;
const goal = (actual: number, objetivo: number, estado = 'activa'): MetaAhorro =>
  ({ idMetaAhorro: 0, titulo: 'Meta', montoActual: actual, montoObjetivo: objetivo, fechaLimite: '2026-12-31', estadoMetaAhorro: estado, idUsuario: 1 }) as MetaAhorro;

const TODAY = '2026-11-26'; // Thursday
const names = new Map([
  [1, 'Comida'],
  [2, 'Transporte'],
]);

describe('profile statistics (US36)', () => {
  it('works with dates, ages and initials', () => {
    expect(diasAntes(TODAY, 1)).toBe('2026-11-25');
    expect(diasAntes('2026-03-01', 1)).toBe('2026-02-28');
    expect(edadEn('2000-11-27', TODAY)).toBe(25); // the birthday is tomorrow
    expect(edadEn('2000-11-26', TODAY)).toBe(26);
    expect(edadEn(null, TODAY)).toBeNull();
    expect(iniciales('Ana Lucía Quispe')).toBe('AQ');
    expect(iniciales('mario')).toBe('M');
    expect(iniciales('  ')).toBe('?');
  });

  it('adds totals, the savings rate of the last 3 months and the completed goals', () => {
    const stats = estadisticasFinancieras(
      [expense('2026-11-02', 300), expense('2026-09-10', 200), expense('2026-06-01', 999)],
      [income('2026-11-01', 1000), income('2026-06-01', 500)],
      [goal(500, 500), goal(10, 100, 'cumplida'), goal(10, 100)],
      TODAY,
    );
    expect(stats.totalIncome).toBe(1500);
    expect(stats.totalExpense).toBe(1499);
    expect(stats.movements).toBe(5);
    // September to November: income 1000, expenses 500 -> 50%
    expect(stats.savingsRate).toBe(50);
    expect(stats.goalsDone).toBe(2);
    expect(stats.goalsTotal).toBe(3);
    expect(estadisticasFinancieras([], [], [], TODAY).savingsRate).toBeNull();
  });

  it('finds the spending habits of the last 90 days', () => {
    const habits = habitosGasto(
      [
        expense('2026-11-26', 60, 1, 'yape'), // Thursday
        expense('2026-11-19', 30, 1, 'yape'), // Thursday
        expense('2026-11-22', 3.5, 1, 'efectivo'), // Sunday, ant expense
        expense('2026-11-23', 3, 2, 'efectivo'), // bus fare: not an ant expense
        expense('2026-01-01', 5000, 2, 'tarjeta'), // outside the 90 days
      ],
      names,
      TODAY,
    );
    expect(habits.count).toBe(4);
    expect(habits.total).toBe(96.5);
    expect(habits.averageTicket).toBe(24.13);
    expect(habits.topCategory).toEqual({ idCategoria: 1, amount: 93.5, percent: 96.9 });
    expect(habits.topWeekday).toEqual({ day: 4, amount: 90 });
    expect(habits.topMethod).toEqual({ method: 'yape', percent: 50 });
    expect(habits.ant).toEqual({ count: 1, total: 3.5, percent: 3.6 });
  });

  it('has no habits without expenses', () => {
    const habits = habitosGasto([], names, TODAY);
    expect(habits.count).toBe(0);
    expect(habits.averageTicket).toBe(0);
    expect(habits.topCategory).toBeNull();
    expect(habits.topWeekday).toBeNull();
    expect(habits.topMethod).toBeNull();
    expect(habits.ant.percent).toBe(0);
  });

  it('counts the streak like the API: from today, or from yesterday if there is nothing today yet', () => {
    expect(calcularRacha(['2026-11-26', '2026-11-25', '2026-11-24', '2026-11-20'], TODAY)).toBe(3);
    expect(calcularRacha(['2026-11-25', '2026-11-24'], TODAY)).toBe(2);
    expect(calcularRacha(['2026-11-23'], TODAY)).toBe(0);
    expect(calcularRacha([], TODAY)).toBe(0);
  });
});

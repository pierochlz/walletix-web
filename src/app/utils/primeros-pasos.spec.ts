import { primerosPasos, clavePrimerosPasosOculto } from './primeros-pasos';

describe('onboarding (first steps of a new user)', () => {
  it('a new user has the 3 steps pending, in order: income, budget, challenge', () => {
    const state = primerosPasos(false, false, false);
    expect(state.steps.map((s) => s.key)).toEqual(['income', 'budget', 'challenge']);
    expect(state.steps.map((s) => s.link)).toEqual(['/incomes', '/budgets', '/challenges']);
    expect(state.done).toBe(0);
    expect(state.complete).toBe(false);
  });

  it('counts the steps already done', () => {
    const state = primerosPasos(true, false, true);
    expect(state.steps.filter((s) => s.done).map((s) => s.key)).toEqual(['income', 'challenge']);
    expect(state.done).toBe(2);
    expect(state.complete).toBe(false);
  });

  it('is complete with the 3 steps done (then the card is not shown)', () => {
    expect(primerosPasos(true, true, true).complete).toBe(true);
  });

  it('remembers "hide" per user', () => {
    expect(clavePrimerosPasosOculto(7)).toBe('walletix_onboarding_hidden_7');
    expect(clavePrimerosPasosOculto(7)).not.toBe(clavePrimerosPasosOculto(8));
  });
});

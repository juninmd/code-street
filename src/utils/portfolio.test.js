import { getCashBalance, updateCashBalance } from './portfolio';

describe('cash balance', () => {
  beforeEach(() => localStorage.clear());

  it('starts new accounts with the simulated $5,000 balance', () => {
    expect(getCashBalance()).toBe(5000);
  });

  it('falls back to the starting balance when stored value is corrupt', () => {
    localStorage.setItem('cash_balance', 'not-a-number');
    expect(getCashBalance()).toBe(5000);
  });

  it('updates and persists the balance from the current value', () => {
    expect(updateCashBalance(-250)).toBe(4750);
    expect(localStorage.getItem('cash_balance')).toBe('4750.00');
    expect(getCashBalance()).toBe(4750);
  });
});

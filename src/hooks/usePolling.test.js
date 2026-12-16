import { renderHook } from '@testing-library/react';
import usePolling from './usePolling';

const setVisibility = (state) => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
  document.dispatchEvent(new Event('visibilitychange'));
};

describe('usePolling', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    jest.useRealTimers();
    setVisibility('visible');
  });

  it('runs immediately and then on every interval', () => {
    const cb = jest.fn();
    renderHook(() => usePolling(cb, 1000));
    expect(cb).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(3000);
    expect(cb).toHaveBeenCalledTimes(4);
  });

  it('skips ticks while the tab is hidden and catches up when it is shown again', () => {
    const cb = jest.fn();
    renderHook(() => usePolling(cb, 1000, { immediate: false }));
    setVisibility('hidden');
    jest.advanceTimersByTime(5000);
    expect(cb).not.toHaveBeenCalled();
    setVisibility('visible');
    expect(cb).toHaveBeenCalledTimes(1);
  });

  it('stops after unmount', () => {
    const cb = jest.fn();
    const { unmount } = renderHook(() => usePolling(cb, 1000));
    unmount();
    jest.advanceTimersByTime(5000);
    expect(cb).toHaveBeenCalledTimes(1);
  });
});

import { showGameScreen } from './game';
import { test, expect, vi } from 'vitest';

vi.mock('../services/ws', () => ({
  sendWS: vi.fn(),
  onWS: vi.fn(),
  offWS: vi.fn(),
}));

test('выбирает корабль по клику в доке', () => {
  const onLeave = vi.fn();

  document.body.innerHTML = '<div id="app"></div>';

  showGameScreen(1, 100, onLeave);
  (document.querySelector('.ship-item[data-size="4"]') as HTMLElement).click();

  const updatedShip = document.querySelector('.ship-item[data-size="4"]') as HTMLElement;

  expect(updatedShip.classList.contains('selected')).toBe(true);
});

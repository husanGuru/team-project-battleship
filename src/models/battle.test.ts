import { applyAttack, canShoot, createBoard, getCell, getRandomTarget } from './battle';

describe('applyAttack', () => {
  it('marks miss and shot', () => {
    const board = createBoard();
    applyAttack(board, 0, 0, 'miss');
    applyAttack(board, 5, 5, 'shot');
    expect(getCell(board, 0, 0)).toBe('miss');
    expect(getCell(board, 5, 5)).toBe('shot');
  });

  it('marks the whole ship as killed', () => {
    const board = createBoard();
    applyAttack(board, 2, 2, 'shot');
    applyAttack(board, 3, 2, 'shot');
    applyAttack(board, 4, 2, 'killed');
    expect(getCell(board, 2, 2)).toBe('killed');
    expect(getCell(board, 3, 2)).toBe('killed');
    expect(getCell(board, 4, 2)).toBe('killed');
  });

  it('does not overwrite a hit with miss around killed ship', () => {
    const board = createBoard();
    applyAttack(board, 0, 0, 'killed');
    applyAttack(board, 0, 0, 'miss');
    expect(getCell(board, 0, 0)).toBe('killed');
  });

  it('ignores cells outside the board', () => {
    const board = createBoard();
    expect(() => applyAttack(board, -1, 10, 'miss')).not.toThrow();
  });
});

describe('canShoot', () => {
  it('allows only empty cells inside the board', () => {
    const board = createBoard();
    applyAttack(board, 1, 1, 'miss');
    expect(canShoot(board, 0, 0)).toBe(true);
    expect(canShoot(board, 1, 1)).toBe(false);
    expect(canShoot(board, 10, 0)).toBe(false);
  });
});

describe('getRandomTarget', () => {
  it('returns a cell that was not shot', () => {
    const board = createBoard();
    applyAttack(board, 0, 0, 'miss');
    expect(getRandomTarget(board, () => 0)).toEqual({ x: 1, y: 0 });
  });

  it('returns null when the board is full', () => {
    const board = createBoard().map((row) => row.map(() => 'miss' as const));
    expect(getRandomTarget(board)).toBeNull();
  });
});

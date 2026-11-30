import { canPlaceShip, fitsOnBoard, getShipCells, toServerShips, TOTAL_SHIPS } from './placement';

describe('getShipCells', () => {
  it('returns horizontal cells', () => {
    expect(getShipCells(2, 3, 3, true)).toEqual([
      { x: 2, y: 3 },
      { x: 3, y: 3 },
      { x: 4, y: 3 },
    ]);
  });

  it('returns vertical cells', () => {
    expect(getShipCells(0, 0, 2, false)).toEqual([
      { x: 0, y: 0 },
      { x: 0, y: 1 },
    ]);
  });
});

describe('fitsOnBoard', () => {
  it('allows a ship touching the right edge', () => {
    expect(fitsOnBoard(6, 0, 4, true)).toBe(true);
  });

  it('rejects a ship going out of the board', () => {
    expect(fitsOnBoard(7, 0, 4, true)).toBe(false);
    expect(fitsOnBoard(0, 8, 3, false)).toBe(false);
  });
});

describe('canPlaceShip', () => {
  const placed = [{ x: 0, y: 0, size: 2, isHorizontal: true }];

  it('allows a ship with one empty cell between', () => {
    expect(canPlaceShip(placed, { x: 3, y: 0, size: 1, isHorizontal: true })).toBe(true);
  });

  it('rejects overlapping ships', () => {
    expect(canPlaceShip(placed, { x: 1, y: 0, size: 2, isHorizontal: false })).toBe(false);
  });

  it('rejects ships touching by corner', () => {
    expect(canPlaceShip(placed, { x: 2, y: 1, size: 1, isHorizontal: true })).toBe(false);
  });
});

describe('toServerShips', () => {
  it('inverts direction for the server', () => {
    const [ship] = toServerShips([{ x: 1, y: 2, size: 4, isHorizontal: true }]);
    expect(ship).toEqual({
      position: { x: 1, y: 2 },
      direction: false,
      length: 4,
      type: 'huge',
    });
  });
});

it('fleet has 10 ships', () => {
  expect(TOTAL_SHIPS).toBe(10);
});

import {
  FLEET,
  canPlaceShip,
  findShipAt,
  fitsOnBoard,
  generateRandomFleet,
  getValidPositions,
  getShipCells,
  toServerShips,
  TOTAL_SHIPS,
} from './placement';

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

describe('findShipAt', () => {
  const placed = [
    { x: 0, y: 0, size: 2, isHorizontal: true },
    { x: 5, y: 5, size: 3, isHorizontal: false },
  ];

  it('finds a ship by any of its cells', () => {
    expect(findShipAt(placed, 1, 0)).toBe(0);
    expect(findShipAt(placed, 5, 7)).toBe(1);
  });

  it('returns -1 for an empty cell', () => {
    expect(findShipAt(placed, 2, 0)).toBe(-1);
  });
});

describe('getValidPositions', () => {
  it('returns all positions on empty board', () => {
    expect(getValidPositions([], 1)).toHaveLength(100);
    // 7 * 10 горизонтальных + 7 * 10 вертикальных
    expect(getValidPositions([], 4)).toHaveLength(140);
  });

  it('skips positions near placed ships', () => {
    const placed = [{ x: 0, y: 0, size: 1, isHorizontal: true }];
    const positions = getValidPositions(placed, 1);
    expect(positions).toHaveLength(96);
    expect(positions).not.toContainEqual({ x: 1, y: 1, size: 1, isHorizontal: true });
  });
});

describe('generateRandomFleet', () => {
  it('uses random to choose a position', () => {
    const [first] = generateRandomFleet(() => 0);
    expect(first).toEqual({ x: 0, y: 0, size: 4, isHorizontal: true });
  });

  it('places the whole fleet', () => {
    const fleet = generateRandomFleet();
    expect(fleet).toHaveLength(TOTAL_SHIPS);
    FLEET.forEach((item) => {
      expect(fleet.filter((ship) => ship.size === item.size)).toHaveLength(item.count);
    });
  });

  it('ships do not touch each other', () => {
    for (let run = 0; run < 50; run++) {
      const fleet = generateRandomFleet();
      fleet.forEach((ship, i) => {
        const others = fleet.filter((_, j) => j !== i);
        expect(canPlaceShip(others, ship)).toBe(true);
      });
    }
  });
});

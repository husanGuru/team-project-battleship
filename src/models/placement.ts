import { Ship } from '../utils/ws';

export const BOARD_SIZE = 10;

export interface PlacedShip {
  x: number;
  y: number;
  size: number;
  isHorizontal: boolean;
}

export const FLEET: { size: number; type: Ship['type']; count: number }[] = [
  { size: 4, type: 'huge', count: 1 },
  { size: 3, type: 'large', count: 2 },
  { size: 2, type: 'medium', count: 3 },
  { size: 1, type: 'small', count: 4 },
];

export const TOTAL_SHIPS = FLEET.reduce((sum, item) => sum + item.count, 0);

export const sizeToType = (size: number): Ship['type'] => {
  if (size === 4) return 'huge';
  if (size === 3) return 'large';
  if (size === 2) return 'medium';
  return 'small';
};

export const getShipCells = (x: number, y: number, size: number, isHorizontal: boolean) =>
  Array.from({ length: size }, (_, i) => ({
    x: isHorizontal ? x + i : x,
    y: isHorizontal ? y : y + i,
  }));

export const fitsOnBoard = (x: number, y: number, size: number, isHorizontal: boolean): boolean =>
  x >= 0 && y >= 0 && (isHorizontal ? x + size <= BOARD_SIZE : y + size <= BOARD_SIZE);

// корабли не могут пересекаться и касаться даже углами
export const canPlaceShip = (placed: PlacedShip[], newShip: PlacedShip): boolean => {
  const { x, y, size, isHorizontal } = newShip;
  if (!fitsOnBoard(x, y, size, isHorizontal)) return false;

  const newCells = getShipCells(x, y, size, isHorizontal);
  return !placed.some((ship) =>
    getShipCells(ship.x, ship.y, ship.size, ship.isHorizontal).some((cell) =>
      newCells.some((c) => Math.abs(c.x - cell.x) <= 1 && Math.abs(c.y - cell.y) <= 1),
    ),
  );
};

// индекс корабля, который занимает клетку, или -1
export const findShipAt = (placed: PlacedShip[], x: number, y: number): number =>
  placed.findIndex((ship) =>
    getShipCells(ship.x, ship.y, ship.size, ship.isHorizontal).some(
      (cell) => cell.x === x && cell.y === y,
    ),
  );

// все позиции, куда можно поставить корабль с учётом уже стоящих
export const getValidPositions = (placed: PlacedShip[], size: number): PlacedShip[] => {
  const positions: PlacedShip[] = [];
  // однопалубному повороты не нужны
  const directions = size === 1 ? [true] : [true, false];

  for (let y = 0; y < BOARD_SIZE; y++) {
    for (let x = 0; x < BOARD_SIZE; x++) {
      directions.forEach((isHorizontal) => {
        const ship = { x, y, size, isHorizontal };
        if (canPlaceShip(placed, ship)) positions.push(ship);
      });
    }
  }
  return positions;
};

export const generateRandomFleet = (random: () => number = Math.random): PlacedShip[] => {
  const placed: PlacedShip[] = [];

  FLEET.forEach((item) => {
    for (let i = 0; i < item.count; i++) {
      const positions = getValidPositions(placed, item.size);
      const ship = positions[Math.floor(random() * positions.length)];
      if (ship) placed.push(ship);
    }
  });

  return placed;
};

// на сервере direction: true значит вертикальный корабль
export const toServerShips = (placed: PlacedShip[]): Ship[] =>
  placed.map((ship) => ({
    position: { x: ship.x, y: ship.y },
    direction: !ship.isHorizontal,
    length: ship.size as Ship['length'],
    type: sizeToType(ship.size),
  }));

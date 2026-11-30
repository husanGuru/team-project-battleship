import { BOARD_SIZE } from './placement';

export type CellState = 'empty' | 'miss' | 'shot' | 'killed';
export type AttackStatus = 'miss' | 'shot' | 'killed';
export type Board = CellState[][];

export const createBoard = (): Board =>
  Array.from({ length: BOARD_SIZE }, () => Array<CellState>(BOARD_SIZE).fill('empty'));

export const isInside = (x: number, y: number): boolean =>
  x >= 0 && y >= 0 && x < BOARD_SIZE && y < BOARD_SIZE;

export const getCell = (board: Board, x: number, y: number): CellState | undefined => board[y]?.[x];

export const canShoot = (board: Board, x: number, y: number): boolean =>
  isInside(x, y) && getCell(board, x, y) === 'empty';

const setCell = (board: Board, x: number, y: number, state: CellState) => {
  const row = board[y];
  if (row && isInside(x, y)) row[x] = state;
};

// сервер присылает killed только для последней клетки,
// поэтому соседние подбитые клетки этого корабля тоже помечаем
const markKilledShip = (board: Board, x: number, y: number) => {
  const stack = [{ x, y }];
  while (stack.length > 0) {
    const cell = stack.pop()!;
    setCell(board, cell.x, cell.y, 'killed');
    const neighbors = [
      { x: cell.x + 1, y: cell.y },
      { x: cell.x - 1, y: cell.y },
      { x: cell.x, y: cell.y + 1 },
      { x: cell.x, y: cell.y - 1 },
    ];
    neighbors.forEach((n) => {
      if (getCell(board, n.x, n.y) === 'shot') stack.push(n);
    });
  }
};

export const applyAttack = (board: Board, x: number, y: number, status: AttackStatus): void => {
  if (!isInside(x, y)) return;

  if (status === 'killed') {
    markKilledShip(board, x, y);
    return;
  }
  // клетку вокруг убитого корабля не перезаписываем промахом
  if (status === 'miss' && getCell(board, x, y) !== 'empty') return;
  setCell(board, x, y, status);
};

export const getRandomTarget = (
  board: Board,
  random: () => number = Math.random,
): { x: number; y: number } | null => {
  const free: { x: number; y: number }[] = [];
  for (let y = 0; y < BOARD_SIZE; y++) {
    for (let x = 0; x < BOARD_SIZE; x++) {
      if (canShoot(board, x, y)) free.push({ x, y });
    }
  }
  if (free.length === 0) return null;
  return free[Math.floor(random() * free.length)] ?? null;
};

import hugeV from '../assets/ships/huge.png';
import hugeH from '../assets/ships/hugeH.png';
import largeV from '../assets/ships/large.png';
import largeH from '../assets/ships/largeH.png';
import mediumV from '../assets/ships/medium.png';
import mediumH from '../assets/ships/mediumH.png';
import smallV from '../assets/ships/small.png';
import smallH from '../assets/ships/smallH.png';
import { AttackPayload, FinishPayload, Ship, TurnPayload } from '../utils/ws';
import { sendWS, onWS, offWS } from '../utils/servises';
import { playSound } from '../utils/sound';
import { Board, applyAttack, canShoot, createBoard, getRandomTarget } from '../models/battle';
import { TOTAL_SHIPS } from '../models/placement';
import { showVictoryModal } from './victoryModal';

interface BattleParams {
  gameId: number;
  playerId: number;
  myShips: Ship[];
  onLeave: () => void;
}

const getImage = (type: string, orientation: 'H' | 'V'): string => {
  if (type === 'huge') return orientation === 'H' ? hugeH : hugeV;
  if (type === 'large') return orientation === 'H' ? largeH : largeV;
  if (type === 'medium') return orientation === 'H' ? mediumH : mediumV;
  return orientation === 'H' ? smallH : smallV;
};

export const renderBattleScreen = ({ gameId, playerId, myShips, onLeave }: BattleParams): void => {
  const container = document.querySelector('#app');
  if (!container) return;

  const generateBoard = (id: string, title: string, isEnemy: boolean): string => {
    let cells = '';
    for (let y = 0; y < 10; y++) {
      for (let x = 0; x < 10; x++) {
        cells += `<div class="cell ${isEnemy ? 'enemy-cell' : ''}" data-x="${x}" data-y="${y}"></div>`;
      }
    }
    return `
      <div class="board-wrapper">
        <h3 class="board-title">${title}</h3>
        <div class="game-board" id="${id}" style="position: relative;">
          ${cells}
        </div>
      </div>
    `;
  };

  container.innerHTML = `
    <div class="game-screen">
      <div class="game-header">
        <h2>Поле боя</h2>
        <p id="turn-indicator" class="turn-indicator">Ожидание начала игры...</p>
        <p id="score" class="score">Потоплено: 0 : 0</p>
      </div>

      <div class="game-layout">
        ${generateBoard('my-battle-board', 'Ваш флот', false)}
        ${generateBoard('enemy-battle-board', 'Флот противника', true)}
      </div>

      <div class="game-controls">
        <button id="btn-random-shot" class="btn-primary">Случайный выстрел</button>
        <button id="btn-leave-battle" class="btn-secondary">Сдаться / Выйти</button>
      </div>
    </div>
  `;

  const myBoardEl = document.getElementById('my-battle-board') as HTMLElement;
  const enemyBoardEl = document.getElementById('enemy-battle-board') as HTMLElement;
  const turnIndicator = document.getElementById('turn-indicator') as HTMLElement;
  const scoreEl = document.getElementById('score') as HTMLElement;
  const btnRandom = document.getElementById('btn-random-shot') as HTMLButtonElement;
  const btnLeave = document.getElementById('btn-leave-battle') as HTMLButtonElement;

  // мои корабли (direction: true - вертикальный)
  myShips.forEach((ship) => {
    const isHorizontal = !ship.direction;
    const shipImg = document.createElement('img');
    shipImg.src = getImage(ship.type, isHorizontal ? 'H' : 'V');
    shipImg.className = 'battle-ship-img';
    // 37px = 35px клетка + 2px отступ
    shipImg.style.left = `${ship.position.x * 37}px`;
    shipImg.style.top = `${ship.position.y * 37}px`;

    const longSide = `${ship.length * 35 + (ship.length - 1) * 2}px`;
    shipImg.style.width = isHorizontal ? longSide : '35px';
    shipImg.style.height = isHorizontal ? '35px' : longSide;

    myBoardEl.appendChild(shipImg);
  });

  // --- СОСТОЯНИЕ ---
  const myBoard = createBoard();
  const enemyBoard = createBoard();
  let isMyTurn = false;
  let isFinished = false;
  let myKills = 0;
  let enemyKills = 0;
  // после killed сервер шлёт промахи вокруг корабля, для них звук не нужен
  let skipMissSound = false;

  const paintBoard = (boardEl: HTMLElement, board: Board) => {
    boardEl.querySelectorAll<HTMLElement>('.cell').forEach((cell) => {
      const state = board[Number(cell.dataset.y)]?.[Number(cell.dataset.x)];
      cell.classList.remove('miss', 'shot', 'killed');
      if (state && state !== 'empty') cell.classList.add(state);
    });
  };

  const updateTurn = () => {
    if (isFinished) return;
    turnIndicator.textContent = isMyTurn ? 'Ваш ход' : 'Ход соперника';
    turnIndicator.classList.toggle('my-turn', isMyTurn);
    enemyBoardEl.classList.toggle('disabled-board', !isMyTurn);
    btnRandom.disabled = !isMyTurn;
  };

  const shoot = (x: number, y: number) => {
    if (!isMyTurn || isFinished || !canShoot(enemyBoard, x, y)) return;
    // блокируем повторный клик до ответа сервера
    isMyTurn = false;
    updateTurn();
    sendWS('attack', { gameId, x, y, indexPlayer: playerId });
  };

  // --- ОБРАБОТЧИКИ СЕРВЕРА ---
  const handleTurn = (data: TurnPayload) => {
    isMyTurn = data.currentPlayer === playerId;
    skipMissSound = false;
    updateTurn();
  };

  const handleAttack = (data: AttackPayload) => {
    const { x, y } = data.position;
    const isMyShot = data.currentPlayer === playerId;
    const board = isMyShot ? enemyBoard : myBoard;

    applyAttack(board, x, y, data.status);
    paintBoard(isMyShot ? enemyBoardEl : myBoardEl, board);

    if (data.status === 'killed') {
      skipMissSound = true;
      if (isMyShot) myKills++;
      else enemyKills++;
      scoreEl.textContent = `Потоплено: ${myKills} : ${enemyKills}`;
    }

    if (data.status !== 'miss' || !skipMissSound) playSound(data.status);
  };

  const handleFinish = (data: FinishPayload) => {
    isFinished = true;
    const isWin = data.winPlayer === playerId;
    // победа, но не все корабли потоплены - значит соперник сдался или вышел
    const enemyLeft = isWin && myKills < TOTAL_SHIPS;

    turnIndicator.textContent = isWin ? 'Победа!' : 'Поражение';
    turnIndicator.classList.toggle('my-turn', isWin);
    enemyBoardEl.classList.add('disabled-board');
    btnRandom.disabled = true;
    btnLeave.textContent = 'В меню';

    showVictoryModal(
      isWin ? 'Вы' : 'Соперник',
      isWin,
      `${myKills} : ${enemyKills}`,
      cleanup,
      enemyLeft ? 'Соперник покинул игру.' : undefined,
    );
  };

  onWS('turn', handleTurn);
  onWS('attack', handleAttack);
  onWS('finish', handleFinish);

  const cleanup = () => {
    offWS('turn', handleTurn);
    offWS('attack', handleAttack);
    offWS('finish', handleFinish);
    onLeave();
  };

  // --- КЛИКИ ---
  enemyBoardEl.addEventListener('click', (e) => {
    const cell = (e.target as HTMLElement).closest<HTMLElement>('.cell');
    if (!cell) return;
    shoot(Number(cell.dataset.x), Number(cell.dataset.y));
  });

  btnRandom.addEventListener('click', () => {
    const target = getRandomTarget(enemyBoard);
    if (target) shoot(target.x, target.y);
  });

  btnLeave.addEventListener('click', () => {
    if (!isFinished) {
      if (!confirm('Сдаться? Победа достанется сопернику.')) return;
      sendWS('surrender', { gameId });
    }
    cleanup();
  });

  updateTurn();
};

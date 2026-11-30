// src/components/game.ts
import hugeV from '../assets/ships/huge.png';
import hugeH from '../assets/ships/hugeH.png';
import largeV from '../assets/ships/large.png';
import largeH from '../assets/ships/largeH.png';
import mediumV from '../assets/ships/medium.png';
import mediumH from '../assets/ships/mediumH.png';
import smallV from '../assets/ships/small.png';
import smallH from '../assets/ships/smallH.png';

import { sendWS, onWS, offWS } from '../utils/servises';
import { startMusic, stopMusic } from '../utils/sound';
import { Ship } from '../utils/ws';
import { renderBattleScreen } from './battleScreen';
import {
  FLEET,
  PlacedShip,
  TOTAL_SHIPS,
  canPlaceShip,
  findShipAt,
  generateRandomFleet,
  getShipCells,
  sizeToType,
  toServerShips,
} from '../models/placement';

export const showGameScreen = (gameId: number, playerId: number, onLeave: () => void): void => {
  const container = document.querySelector('#app');
  if (!container) return;

  startMusic();

  // --- СОСТОЯНИЕ ---
  let myShips: Ship[] = [];
  const placedShipsData: PlacedShip[] = [];

  let selectedShipSize = 0;
  let isHorizontal = true;

  const remainingFleet = FLEET.map((item) => ({ ...item }));

  const getImage = (type: string, orientation: 'H' | 'V'): string => {
    if (type === 'huge') return orientation === 'H' ? hugeH : hugeV;
    if (type === 'large') return orientation === 'H' ? largeH : largeV;
    if (type === 'medium') return orientation === 'H' ? mediumH : mediumV;
    return orientation === 'H' ? smallH : smallV;
  };

  let hoveredCell: { x: number; y: number } | null = null;

  const clearPreview = () => {
    document
      .querySelectorAll('.cell.preview-valid, .cell.preview-invalid')
      .forEach((c) => c.classList.remove('preview-valid', 'preview-invalid'));
    document
      .querySelectorAll('#player-board img.ship-hover')
      .forEach((img) => img.classList.remove('ship-hover'));
  };

  // зелёный - можно поставить, красный - нельзя
  const showPreview = () => {
    clearPreview();
    if (!hoveredCell) return;
    const { x, y } = hoveredCell;

    // наведение на стоящий корабль - подсвечиваем, что его можно взять
    const shipIndex = findShipAt(placedShipsData, x, y);
    if (shipIndex !== -1) {
      document.querySelectorAll('#player-board img')[shipIndex]?.classList.add('ship-hover');
      return;
    }
    if (selectedShipSize === 0) return;

    const ship = { x, y, size: selectedShipSize, isHorizontal };
    const previewClass = canPlaceShip(placedShipsData, ship) ? 'preview-valid' : 'preview-invalid';
    getShipCells(x, y, selectedShipSize, isHorizontal).forEach((c) => {
      document
        .querySelector(`#player-board .cell[data-x="${c.x}"][data-y="${c.y}"]`)
        ?.classList.add(previewClass);
    });
  };

  // Поворот
  const handleRotate = (e: KeyboardEvent) => {
    if (e.code === 'KeyR' && selectedShipSize > 0) {
      isHorizontal = !isHorizontal;
      renderDock();
      showPreview();
    }
  };

  // Перерисовка ДОКА
  const renderDock = () => {
    const dock = document.getElementById('ship-dock');
    if (!dock) return;

    let dockHTML = '<h3>Ваш флот:</h3>';
    remainingFleet.forEach((item) => {
      const isSelected = selectedShipSize === item.size ? 'selected' : '';
      const isDisabled = item.count === 0 ? 'disabled' : '';

      // 'H', чтобы корабли не крутились
      dockHTML += `
        <div class="ship-item ${isSelected} ${isDisabled}" data-size="${item.size}">
          <img src="${getImage(item.type, 'H')}" alt="${item.type}" class="ship-image" />
          <span>x${item.count}</span>
        </div>
      `;
    });
    dock.innerHTML = dockHTML;
  };

  // --- РЕНДЕР ЭКРАНА РАССТАНОВКИ ---
  const renderPlacement = () => {
    let cellsHTML = '';
    for (let y = 0; y < 10; y++) {
      for (let x = 0; x < 10; x++) {
        cellsHTML += `<div class="cell" data-x="${x}" data-y="${y}"></div>`;
      }
    }

    container.innerHTML = `
      <div class="game-screen">
        <div class="game-header">
          <h2>Расстановка кораблей</h2>
          <p>Выберите корабль и нажмите <b>R</b>, чтобы повернуть</p>
          <p>Кликните по кораблю на поле, чтобы переставить его</p>
        </div>
        <div class="game-layout">
          <div class="dock" id="ship-dock"></div>
          <div class="board-wrapper">
            <div class="game-board" id="player-board" style="position: relative;">${cellsHTML}</div>
          </div>
        </div>
        <div class="game-controls">
          <button id="btn-random" class="btn-primary">Случайная расстановка</button>
          <button id="btn-ready" class="btn-primary" style="opacity: 0.5; pointer-events: none;">Готов к бою</button>
          <button id="btn-leave" class="btn-secondary">Выйти в меню</button>
        </div>
      </div>
    `;

    // Первичная отрисовка дока
    renderDock();

    document.getElementById('btn-leave')?.addEventListener('click', () => {
      sendWS('surrender', { gameId });
      cleanup();
    });

    setupPlacementLogic();
  };

  const setupPlacementLogic = () => {
    const board = document.getElementById('player-board') as HTMLElement;
    const dock = document.getElementById('ship-dock') as HTMLElement;
    const btnReady = document.getElementById('btn-ready') as HTMLButtonElement;
    const btnRandom = document.getElementById('btn-random') as HTMLButtonElement;

    const drawShip = (ship: PlacedShip) => {
      const shipImg = document.createElement('img');
      shipImg.src = getImage(sizeToType(ship.size), ship.isHorizontal ? 'H' : 'V');
      shipImg.style.position = 'absolute';
      shipImg.style.left = `${ship.x * 37}px`;
      shipImg.style.top = `${ship.y * 37}px`;
      shipImg.style.pointerEvents = 'none';

      const longSide = `${ship.size * 35 + (ship.size - 1) * 2}px`;
      shipImg.style.width = ship.isHorizontal ? longSide : '35px';
      shipImg.style.height = ship.isHorizontal ? '35px' : longSide;
      board.appendChild(shipImg);
    };

    const pickUpShip = (index: number) => {
      const [ship] = placedShipsData.splice(index, 1);
      if (!ship) return;

      board.querySelectorAll('img').forEach((img) => img.remove());
      placedShipsData.forEach(drawShip);

      const fleetItem = remainingFleet.find((item) => item.size === ship.size);
      if (fleetItem) fleetItem.count += 1;

      selectedShipSize = ship.size;
      isHorizontal = ship.isHorizontal;
      renderDock();
      showPreview();
      updateReadyButton();
    };

    const updateReadyButton = () => {
      const isReady = placedShipsData.length === TOTAL_SHIPS;
      btnReady.style.opacity = isReady ? '1' : '0.5';
      btnReady.style.pointerEvents = isReady ? 'auto' : 'none';
    };

    // Выбор корабля
    dock.addEventListener('click', (e) => {
      const target = (e.target as HTMLElement).closest('.ship-item') as HTMLElement;
      // Если корабль закончился (disabled) - игнорируем клик
      if (!target || target.classList.contains('disabled')) return;

      selectedShipSize = Number(target.dataset.size);
      isHorizontal = true;
      renderDock(); // Выделяем выбранный
    });

    window.addEventListener('keydown', handleRotate);

    // Призрак при наведении
    board.addEventListener('mouseover', (e) => {
      const cell = (e.target as HTMLElement).closest('.cell') as HTMLElement;
      if (!cell) return;
      hoveredCell = { x: Number(cell.dataset.x), y: Number(cell.dataset.y) };
      showPreview();
    });

    board.addEventListener('mouseleave', () => {
      hoveredCell = null;
      clearPreview();
    });

    // Установка корабля
    board.addEventListener('click', (e) => {
      const cell = (e.target as HTMLElement).closest('.cell') as HTMLElement;
      if (!cell) return;
      const x = Number(cell.dataset.x);
      const y = Number(cell.dataset.y);

      // клик по стоящему кораблю - берём его обратно в руку
      const shipIndex = findShipAt(placedShipsData, x, y);
      if (shipIndex !== -1) {
        pickUpShip(shipIndex);
        return;
      }

      if (selectedShipSize === 0) return;

      if (!canPlaceShip(placedShipsData, { x, y, size: selectedShipSize, isHorizontal })) {
        board.animate(
          [
            { transform: 'translateX(0)' },
            { transform: 'translateX(-6px)' },
            { transform: 'translateX(6px)' },
            { transform: 'translateX(0)' },
          ],
          { duration: 250 },
        );
        return;
      }

      // Находим корабль и минус количество
      const fleetItem = remainingFleet.find((f) => f.size === selectedShipSize);
      if (!fleetItem || fleetItem.count <= 0) {
        return;
      }

      fleetItem.count -= 1;

      const ship = { x, y, size: selectedShipSize, isHorizontal };
      placedShipsData.push(ship);
      drawShip(ship);

      // Если корабли этого типа закончились — снимаем выделение
      if (fleetItem.count === 0) {
        selectedShipSize = 0;
      }

      // Обновляем док (цифры уменьшатся, если 0 - станет серым)
      renderDock();
      showPreview();

      updateReadyButton();
    });

    // Случайная расстановка (заменяет уже поставленные корабли)
    btnRandom.addEventListener('click', () => {
      board.querySelectorAll('img').forEach((img) => img.remove());
      placedShipsData.length = 0;
      placedShipsData.push(...generateRandomFleet());
      placedShipsData.forEach(drawShip);

      remainingFleet.forEach((item) => (item.count = 0));
      selectedShipSize = 0;
      renderDock();
      clearPreview();
      updateReadyButton();
    });

    // КНОПКА ГОТОВ
    btnReady.addEventListener('click', () => {
      if (placedShipsData.length !== TOTAL_SHIPS) return;

      myShips = toServerShips(placedShipsData);

      window.removeEventListener('keydown', handleRotate);
      sendWS('add_ships', {
        gameId,
        ships: myShips,
        indexPlayer: playerId,
      });
      showWaitingForOpponent();
    });
  };

  // --- ЭКРАН ОЖИДАНИЯ ---
  const showWaitingForOpponent = () => {
    container.innerHTML = `
      <div class="waiting-screen">
        <h2>Корабли расставлены!</h2>
        <p>Ожидание готовности соперника...</p>
        <div class="loader"></div>
        ${
          import.meta.env.DEV
            ? `<button id="btn-dev-battle" class="btn-primary" style="margin-top: 30px; background: #8e44ad;">
          🛠 DEV: Начать бой (без второго игрока)
        </button>`
            : ''
        }
      </div>
    `;

    document.getElementById('btn-dev-battle')?.addEventListener('click', handleStartGame);
  };

  // --- СЛУШАТЕЛЬ СТАРТА ---
  const handleStartGame = () => {
    offWS('start_game', handleStartGame);
    offWS('finish', handleEnemyLeft);
    renderBattleScreen({ gameId, playerId, myShips, onLeave: cleanup });
  };

  // соперник вышел, пока мы расставляли корабли
  const handleEnemyLeft = () => {
    alert('Соперник покинул игру');
    cleanup();
  };

  onWS('start_game', handleStartGame);
  onWS('finish', handleEnemyLeft);

  // --- ОЧИСТКА ---
  function cleanup() {
    window.removeEventListener('keydown', handleRotate);
    offWS('start_game', handleStartGame);
    offWS('finish', handleEnemyLeft);
    stopMusic();
    onLeave();
  }

  // Запускаем
  renderPlacement();
};

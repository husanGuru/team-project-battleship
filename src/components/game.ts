// src/components/game.ts
import hugeV from '../assets/ships/huge.png';
import hugeH from '../assets/ships/hugeH.png';
import largeV from '../assets/ships/large.png';
import largeH from '../assets/ships/largeH.png';
import mediumV from '../assets/ships/medium.png';
import mediumH from '../assets/ships/mediumH.png';
import smallV from '../assets/ships/small.png';
import smallH from '../assets/ships/smallH.png';
import bgMusicSrc from '../assets/sounds/music.mp3';

import { sendWS, onWS, offWS } from '../utils/servises';
import { renderBattleScreen, Ship } from './battleScreen';

export const showGameScreen = (gameId: number, _playerId: number, onLeave: () => void): void => {
  const container = document.querySelector('#app');
  if (!container) return;

  // --- МУЗЫКА ---
  const bgMusic = new Audio(bgMusicSrc);
  bgMusic.loop = true;
  bgMusic.volume = 0.3;
  bgMusic.play().catch(() => {});

  // --- СОСТОЯНИЕ ---
  let myShips: Ship[] = [];
  const placedShipsData: { x: number; y: number; size: number; isHorizontal: boolean }[] = [];

  let selectedShipSize = 0;
  let isHorizontal = true;

  // Ships in docs
  const remainingFleet = [
    { size: 4, type: 'huge', count: 1 },
    { size: 3, type: 'large', count: 2 },
    { size: 2, type: 'medium', count: 3 },
    { size: 1, type: 'small', count: 4 },
  ];

  const getImage = (type: string, orientation: 'H' | 'V'): string => {
    if (type === 'huge') return orientation === 'H' ? hugeH : hugeV;
    if (type === 'large') return orientation === 'H' ? largeH : largeV;
    if (type === 'medium') return orientation === 'H' ? mediumH : mediumV;
    return orientation === 'H' ? smallH : smallV;
  };

  const TOTAL_SHIPS = remainingFleet.reduce((sum, item) => sum + item.count, 0);

  const sizeToType = (size: number): Ship['type'] => {
    if (size === 4) return 'huge';
    if (size === 3) return 'large';
    if (size === 2) return 'medium';
    return 'small';
  };

  const getShipCells = (x: number, y: number, size: number, horizontal: boolean) =>
    Array.from({ length: size }, (_, i) => ({
      x: horizontal ? x + i : x,
      y: horizontal ? y : y + i,
    }));

  const fitsOnBoard = (x: number, y: number, size: number, horizontal: boolean): boolean =>
    horizontal ? x + size <= 10 : y + size <= 10;

  // Корабли не могут пересекаться и касаться друг друга (даже по диагонали)
  const hasConflict = (x: number, y: number, size: number, horizontal: boolean): boolean => {
    const newCells = getShipCells(x, y, size, horizontal);
    return placedShipsData.some((ship) =>
      getShipCells(ship.x, ship.y, ship.size, ship.isHorizontal).some((placed) =>
        newCells.some(
          (cell) => Math.abs(cell.x - placed.x) <= 1 && Math.abs(cell.y - placed.y) <= 1,
        ),
      ),
    );
  };

  const clearPreview = () => {
    document
      .querySelectorAll('.cell.preview-valid')
      .forEach((c) => c.classList.remove('preview-valid'));
  };

  // Поворот (R). Именованный обработчик, чтобы снять его при выходе с экрана
  const handleRotate = (e: KeyboardEvent) => {
    if (e.code === 'KeyR' && selectedShipSize > 0) {
      isHorizontal = !isHorizontal;
      renderDock();
      clearPreview();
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
        </div>
        <div class="game-layout">
          <div class="dock" id="ship-dock"></div>
          <div class="board-wrapper">
            <div class="game-board" id="player-board" style="position: relative;">${cellsHTML}</div>
          </div>
        </div>
        <div class="game-controls">
          <button id="btn-ready" class="btn-primary" style="opacity: 0.5; pointer-events: none;">Готов к бою</button>
          <button id="btn-leave" class="btn-secondary">Выйти в меню</button>
        </div>
      </div>
    `;

    // Первичная отрисовка дока
    renderDock();

    document.getElementById('btn-leave')?.addEventListener('click', () => {
      bgMusic.pause();
      cleanup();
    });

    setupPlacementLogic();
  };

  const setupPlacementLogic = () => {
    const board = document.getElementById('player-board') as HTMLElement;
    const dock = document.getElementById('ship-dock') as HTMLElement;
    const btnReady = document.getElementById('btn-ready') as HTMLButtonElement;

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

    // Призрак при наведении (только если корабль можно поставить)
    board.addEventListener('mouseover', (e) => {
      const cell = (e.target as HTMLElement).closest('.cell') as HTMLElement;
      if (!cell || selectedShipSize === 0) return;
      const x = Number(cell.dataset.x);
      const y = Number(cell.dataset.y);
      clearPreview();

      if (!fitsOnBoard(x, y, selectedShipSize, isHorizontal)) return;
      if (hasConflict(x, y, selectedShipSize, isHorizontal)) return;

      getShipCells(x, y, selectedShipSize, isHorizontal).forEach((c) => {
        document
          .querySelector(`.cell[data-x="${c.x}"][data-y="${c.y}"]`)
          ?.classList.add('preview-valid');
      });
    });

    board.addEventListener('mouseleave', clearPreview);

    // Установка корабля
    board.addEventListener('click', (e) => {
      const cell = (e.target as HTMLElement).closest('.cell') as HTMLElement;
      if (!cell || selectedShipSize === 0) return;
      const x = Number(cell.dataset.x);
      const y = Number(cell.dataset.y);

      if (!fitsOnBoard(x, y, selectedShipSize, isHorizontal)) return;

      if (hasConflict(x, y, selectedShipSize, isHorizontal)) {
        alert('Корабли не могут пересекаться или касаться друг друга!');
        return;
      }

      // Находим корабль и минус количество
      const fleetItem = remainingFleet.find((f) => f.size === selectedShipSize);
      if (!fleetItem || fleetItem.count <= 0) {
        return;
      }

      fleetItem.count -= 1;

      placedShipsData.push({ x, y, size: selectedShipSize, isHorizontal });

      // Отрисовка корабля
      const shipImg = document.createElement('img');
      shipImg.src = getImage(sizeToType(selectedShipSize), isHorizontal ? 'H' : 'V');
      shipImg.style.position = 'absolute';
      shipImg.style.left = `${x * 37}px`;
      shipImg.style.top = `${y * 37}px`;
      shipImg.style.pointerEvents = 'none';

      if (isHorizontal) {
        shipImg.style.width = `${selectedShipSize * 35 + (selectedShipSize - 1) * 2}px`;
        shipImg.style.height = `35px`;
      } else {
        shipImg.style.width = `35px`;
        shipImg.style.height = `${selectedShipSize * 35 + (selectedShipSize - 1) * 2}px`;
      }
      board.appendChild(shipImg);

      // Если корабли этого типа закончились — снимаем выделение
      if (fleetItem.count === 0) {
        selectedShipSize = 0;
      }

      // Обновляем док (цифры уменьшатся, если 0 - станет серым)
      renderDock();
      clearPreview();

      // Активация кнопки — только когда расставлен весь флот
      if (placedShipsData.length === TOTAL_SHIPS) {
        btnReady.style.opacity = '1';
        btnReady.style.pointerEvents = 'auto';
      }
    });

    // КНОПКА ГОТОВ
    btnReady.addEventListener('click', () => {
      if (placedShipsData.length !== TOTAL_SHIPS) return;

      myShips = placedShipsData.map((ship) => ({
        position: { x: ship.x, y: ship.y },
        direction: ship.isHorizontal,
        length: ship.size,
        type: sizeToType(ship.size),
      }));

      window.removeEventListener('keydown', handleRotate);
      sendWS('add_ships', {
        gameId,
        ships: myShips,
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

    document.getElementById('btn-dev-battle')?.addEventListener('click', () => {
      renderBattleScreen(myShips, cleanup);
    });
  };

  // --- СЛУШАТЕЛЬ СТАРТА ---
  const handleStartGame = () => {
    renderBattleScreen(myShips, cleanup);
  };

  onWS('start_game', handleStartGame);

  // --- ОЧИСТКА ---
  function cleanup() {
    window.removeEventListener('keydown', handleRotate);
    offWS('start_game', handleStartGame);
    bgMusic.pause();
    onLeave();
  }

  // Запускаем
  renderPlacement();
};

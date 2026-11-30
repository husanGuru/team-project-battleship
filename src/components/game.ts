// src/components/game.ts
import hugeV from '../assets/ships/huge.png';
import hugeH from '../assets/ships/hugeH.png';
import largeV from '../assets/ships/large.png';
import largeH from '../assets/ships/largeH.png';
import mediumV from '../assets/ships/medium.png';
import mediumH from '../assets/ships/mediumH.png';
import smallV from '../assets/ships/small.png';
import smallH from '../assets/ships/smallH.png';
// import bgMusicSrc from '../assets/sounds/music.mp3';

import { sendWS, onWS, offWS } from '../utils/servises';
import { renderBattleScreen, Ship } from './battleScreen';

export const showGameScreen = (gameId: number, playerId: number, onLeave: () => void): void => {
  const container = document.querySelector('#app');
  if (!container) return;

  // // --- МУЗЫКА ---
  // const bgMusic = new Audio(bgMusicSrc);
  // bgMusic.loop = true;
  // bgMusic.volume = 0.3;
  // bgMusic.play().catch(() => {});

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
      // bgMusic.pause();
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
      // Если корабль закончился (disabled)
      if (!target || target.classList.contains('disabled')) return;

      selectedShipSize = Number(target.dataset.size);
      isHorizontal = true;
      renderDock(); // Выделяем выбранный
    });

    // Поворот
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyR' && selectedShipSize > 0) {
        isHorizontal = !isHorizontal;
        renderDock(); // Перерисовываем, чтобы картинка в доке повернулась
        document
          .querySelectorAll('.cell.preview-valid')
          .forEach((c) => c.classList.remove('preview-valid'));
      }
    });

    // Призрак при наведении
    board.addEventListener('mouseover', (e) => {
      const cell = (e.target as HTMLElement).closest('.cell') as HTMLElement;
      if (!cell || selectedShipSize === 0) return;
      const x = Number(cell.dataset.x);
      const y = Number(cell.dataset.y);
      document
        .querySelectorAll('.cell.preview-valid')
        .forEach((c) => c.classList.remove('preview-valid'));

      if (isHorizontal && x + selectedShipSize > 10) return;
      if (!isHorizontal && y + selectedShipSize > 10) return;

      for (let i = 0; i < selectedShipSize; i++) {
        const tx = isHorizontal ? x + i : x;
        const ty = isHorizontal ? y : y + i;
        document
          .querySelector(`.cell[data-x="${tx}"][data-y="${ty}"]`)
          ?.classList.add('preview-valid');
      }
    });

    board.addEventListener('mouseleave', () => {
      document
        .querySelectorAll('.cell.preview-valid')
        .forEach((c) => c.classList.remove('preview-valid'));
    });

    // Установка корабля
    board.addEventListener('click', (e) => {
      const cell = (e.target as HTMLElement).closest('.cell') as HTMLElement;
      if (!cell || selectedShipSize === 0) return;
      const x = Number(cell.dataset.x);
      const y = Number(cell.dataset.y);

      if (isHorizontal && x + selectedShipSize > 10) return;
      if (!isHorizontal && y + selectedShipSize > 10) return;

      // Проверка
      const isOccupied = placedShipsData.some((ship) => {
        for (let i = 0; i < ship.size; i++) {
          const checkX = ship.isHorizontal ? ship.x + i : ship.x;
          const checkY = ship.isHorizontal ? ship.y : ship.y + i;
          if (checkX === x && checkY === y) return true; // Проверка на пересечение (по левому верхнему углу)
        }
        return false;
      });

      if (isOccupied) {
        alert('Здесь уже стоит корабль!');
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
      const typeStr =
        selectedShipSize === 4
          ? 'huge'
          : selectedShipSize === 3
            ? 'large'
            : selectedShipSize === 2
              ? 'medium'
              : 'small';
      shipImg.src = getImage(typeStr, isHorizontal ? 'H' : 'V');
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
      document
        .querySelectorAll('.cell.preview-valid')
        .forEach((c) => c.classList.remove('preview-valid'));

      // Активация кнопки (если поставили >= 4 кораблей)
      if (placedShipsData.length >= 4) {
        btnReady.style.opacity = '1';
        btnReady.style.pointerEvents = 'auto';
      }
    });

    // КНОПКА ГОТОВ
    btnReady.addEventListener('click', () => {
      myShips = placedShipsData.map((ship) => ({
        position: { x: ship.x, y: ship.y },
        direction: ship.isHorizontal,
        length: ship.size,
        type:
          ship.size === 4
            ? 'huge'
            : ship.size === 3
              ? 'large'
              : ship.size === 2
                ? 'medium'
                : 'small',
      }));

      sendWS('add_ships', {
        gameId,
        ships: myShips,
      }); // Пока закомментируем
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
        
        <button id="btn-dev-battle" class="btn-primary" style="margin-top: 30px; background: #8e44ad;">
          🛠 DEV: Начать бой (без второго игрока)
        </button>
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
    offWS('start_game', handleStartGame);
    // bgMusic.pause();
    onLeave();
  }

  // Запускаем
  renderPlacement();
};

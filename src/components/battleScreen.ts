import hugeV from '../assets/ships/huge.png';
import hugeH from '../assets/ships/hugeH.png';
import largeV from '../assets/ships/large.png';
import largeH from '../assets/ships/largeH.png';
import mediumV from '../assets/ships/medium.png';
import mediumH from '../assets/ships/mediumH.png';
import smallV from '../assets/ships/small.png';
import smallH from '../assets/ships/smallH.png';
// import { showVictoryModal } from './victoryModal';

export interface Ship {
  position: { x: number; y: number };
  direction: boolean; // true - горизонтально, false - вертикально
  length: number;
  type: 'small' | 'medium' | 'large' | 'huge';
}

// Вспомогательная функция для картинок
const getImage = (type: string, orientation: 'H' | 'V'): string => {
  if (type === 'huge') return orientation === 'H' ? hugeH : hugeV;
  if (type === 'large') return orientation === 'H' ? largeH : largeV;
  if (type === 'medium') return orientation === 'H' ? mediumH : mediumV;
  return orientation === 'H' ? smallH : smallV;
};

export const renderBattleScreen = (myShips: Ship[], onLeave: () => void): void => {
  const container = document.querySelector('#app');
  if (!container) return;

  // Генерируем сетку 10x10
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
        <p id="turn-indicator" style="color: #f1c40f; font-weight: bold;">Ожидание начала игры...</p>
      </div>
      
      <div class="game-layout">
        <!-- Левое поле: Ваши корабли -->
        ${generateBoard('my-battle-board', 'Ваш флот', false)}
        
        <!-- Правое поле: Для выстрелов по врагу -->
        ${generateBoard('enemy-battle-board', 'Флот противника', true)}
      </div>
      
      <div class="game-controls">
        <button id="btn-leave-battle" class="btn-secondary">Сдаться / Выйти</button>
      </div>
    </div>
  `;

  // 1. Отрисовываем мои корабли на левом поле
  const myBoard = document.getElementById('my-battle-board') as HTMLElement;
  myShips.forEach((ship) => {
    const shipImg = document.createElement('img');
    shipImg.src = getImage(ship.type, ship.direction ? 'H' : 'V');
    shipImg.style.position = 'absolute';

    // 37px = 35px (клетка) + 2px (отступ сетки)
    shipImg.style.left = `${ship.position.x * 37}px`;
    shipImg.style.top = `${ship.position.y * 37}px`;
    shipImg.style.pointerEvents = 'none'; // Чтобы клики проходили сквозь картинку

    if (ship.direction) {
      shipImg.style.width = `${ship.length * 35 + (ship.length - 1) * 2}px`;
      shipImg.style.height = `35px`;
    } else {
      shipImg.style.width = `35px`;
      shipImg.style.height = `${ship.length * 35 + (ship.length - 1) * 2}px`;
    }

    myBoard.appendChild(shipImg);
  });

  // 2. Обработчик выхода
  document.getElementById('btn-leave-battle')?.addEventListener('click', onLeave);

  // =====================================================================
  // TODO: МЕСТО ДЛЯ ЛОГИКИ Игры
  // =====================================================================

  // =====================================================================
  // СИМУЛЯЦИЯ ПОБЕДЫ (ЧЕРЕЗ 5 СЕКУНД)
  // =====================================================================
  // const victoryTimer = setTimeout(() => {
  //   // Имитация победы
  //   showVictoryModal(
  //     'Вы', // Имя победителя
  //     true, // isWinner (победил ли текущий игрок)
  //     '10 : 5', // Счет
  //     onLeave, // Что делать при закрытии (выход в меню)
  //   );
  // }, 5000);

  // // Очистка таймера
  // document.getElementById('btn-leave-battle')?.addEventListener('click', () => {
  //   clearTimeout(victoryTimer);
  //   onLeave();
  // });

  // Функции для тестов
  const enemyBoard = document.getElementById('enemy-battle-board') as HTMLElement;
  enemyBoard.addEventListener('click', (e) => {
    const cell = (e.target as HTMLElement).closest('.cell') as HTMLElement;
    if (!cell) return;

    // Координаты клика:
    const x = Number(cell.dataset.x);
    const y = Number(cell.dataset.y);

    console.log(`Сделан клик по вражескому полю: X=${x}, Y=${y}.`);

    // Временная визуализация для теста:
    cell.classList.add('miss');
  });
};

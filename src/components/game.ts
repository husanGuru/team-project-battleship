export const showGameScreen = (gameId: number, playerId: number, onLeave: () => void): void => {
  const container = document.querySelector('#app');
  if (!container) return;

  const generateBoard = (id: string, title: string): string => {
    let cellsHTML = '';
    for (let row = 0; row < 10; row++) {
      for (let col = 0; col < 10; col++) {
        cellsHTML += `<div class="cell" data-x="${col}" data-y="${row}"></div>`;
      }
    }

    return `
      <div class="game-board-container">
        <h3 class="board-title">${title}</h3>
        <div class="game-board" id="${id}">
          ${cellsHTML}
        </div>
      </div>
    `;
  };

  container.innerHTML = `
    <div class="game-screen">
      <div class="game-header">
        <h2>Игра началась!</h2>
        <p>ID игры: ${gameId} | Игрок: ${playerId}</p>
      </div>

      <!-- Обертка для двух полей -->
      <div class="game-boards-wrapper">
        ${generateBoard('player-board', 'Ваше поле')}
        ${generateBoard('enemy-board', 'Поле противника')}
      </div>

      <div class="game-controls">
        <button id="btn-leave" class="btn-secondary">Выйти в меню</button>
      </div>
    </div>
  `;

  document.querySelector('#btn-leave')?.addEventListener('click', onLeave);

  // Функции для тестов
  const playerBoard = document.getElementById('player-board');
  playerBoard?.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    if (target.classList.contains('cell')) {
      target.classList.toggle('ship-placed');
    }
  });

  const enemyBoard = document.getElementById('enemy-board');
  enemyBoard?.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    if (target.classList.contains('cell')) {
      target.classList.add('shot-miss');
    }
  });
};

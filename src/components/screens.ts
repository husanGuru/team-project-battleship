import { showGameScreen } from './game';

export const showWaitingScreen = (onCancel: () => void, onDevSkip: () => void): void => {
  const container = document.querySelector('#app');
  if (!container) return;

  container.innerHTML = `
    <div class="waiting-screen">
      <h2>Комната создана!</h2>
      <p>Ожидание второго игрока...</p>
      <div class="loader"></div>
      <p style="margin-top: 20px; color: gray; font-size: 0.9em;">Как только соперник подключится, игра начнется.</p>
      
      <div style="margin-top: 30px; display: flex; gap: 15px; justify-content: center;">
        <button id="btn-cancel-waiting" class="btn-secondary">Отменить</button>
        <!-- Кнопка для разработки -->
        <button id="btn-dev-skip" class="btn-primary">Dev: Начать игру</button>
      </div>
    </div>
  `;

  document.querySelector('#btn-cancel-waiting')?.addEventListener('click', onCancel);

  document.querySelector('#btn-dev-skip')?.addEventListener('click', () => {
    showGameScreen(999, 1, () => window.location.reload());
  });

  document.querySelector('#btn-dev-skip')?.addEventListener('click', onDevSkip);
};

export const showGameStartedPlaceholder = (idGame: number): void => {
  const container = document.querySelector('#app');
  if (!container) return;

  container.innerHTML = `
    <div class="waiting-screen">
      <h2>Игра началась!</h2>
      <p>ID игры: ${idGame}</p>
      <p>Переход к расстановке кораблей...</p>
    </div>
  `;
};

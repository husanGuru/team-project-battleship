export const showVictoryModal = (
  winnerName: string,
  isWinner: boolean,
  score: string,
  onClose: () => void,
  message?: string,
): void => {
  const defaultMessage = isWinner
    ? 'Вы потопили все корабли противника!'
    : 'Все ваши корабли уничтожены.';

  // Создаем оверлей
  const modalOverlay = document.createElement('div');
  modalOverlay.className = 'modal__overlay';
  modalOverlay.id = 'victory-modal';

  // Разметка модалки
  modalOverlay.innerHTML = `
    <div class="modal">
      <h2 class="modal__title">${isWinner ? 'Победа!' : 'Поражение'}</h2>
      
      <div class="modal__content">
        <p class="modal__subtitle">
          ${message ?? defaultMessage}
        </p>
        
        <p class="modal__description">
          Победитель: <strong>${winnerName}</strong>
        </p>
        
        <p class="modal__description">
          Счет игры: <strong>${score}</strong>
        </p>
      </div>

      <div class="modal__controls">
        <div class="modal__close" id="btn-victory-close">Выйти в меню</div>
      </div>
    </div>
  `;

  // Добавление на страницу
  document.body.appendChild(modalOverlay);

  // Обработчик закрытия
  document.getElementById('btn-victory-close')?.addEventListener('click', () => {
    modalOverlay.remove();
    onClose();
  });
};

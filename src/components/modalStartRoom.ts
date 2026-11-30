// src/components/modalStartRoom.ts
import { connectWS, sendWS, onWS } from '../utils/servises';
import { offWS } from '../utils/servises';
import {
  RegResponse,
  CreateRoomPayload,
  AddUserToRoomPayload,
  CreateGamePayload,
} from '../utils/ws';
import { setPlayerIndex } from './initRoomsList';
import { showWaitingScreen, showGameStartedPlaceholder } from './screens';
import { homePage } from './homaPage';
import { showGameScreen } from './game';

export const modalStartRoom = (roomIdToJoin?: number): void => {
  connectWS();

  const createModal = (): HTMLElement => {
    const modal = document.createElement('div');
    modal.className = 'modal__overlay';

    const btnText = roomIdToJoin ? 'Войти в игру' : 'Создать комнату';
    const passwordLabel = roomIdToJoin ? 'Пароль комнаты' : 'Пароль (станет паролём комнаты)';

    modal.innerHTML = `
      <div class="modal">
        <h3 class="modal__title">Ваш никнейм</h3>
        <input type="text" id="input-nickname" class="modal__input modal__input-name" placeholder="nagibator67"/>

        <h3 class="modal__title">${passwordLabel}</h3>
        <input type="password" id="input-password" class="modal__input modal__input-name" placeholder="***"/>

        <div class="modal__controls">
          <div class="modal__create" id="btn-action">${btnText}</div>
          <div class="modal__close">Закрыть</div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    document.body.classList.add('no-scroll');

    modal.querySelector('.modal__close')?.addEventListener('click', () => {
      cleanup();
    });

    modal.addEventListener('click', (e: MouseEvent) => {
      if (e.target instanceof HTMLElement && e.target.classList.contains('modal__overlay')) {
        cleanup();
      }
    });

    modal.querySelector('#btn-action')?.addEventListener('click', () => {
      const nicknameInput = document.querySelector('#input-nickname') as HTMLInputElement;
      const passwordInput = document.querySelector('#input-password') as HTMLInputElement;

      const nickname = nicknameInput?.value.trim();
      const password = passwordInput?.value.trim();

      if (!nickname || !password) {
        alert('Пожалуйста, введите никнейм и пароль!');
        return;
      }

      capturedPassword = password;

      // Повторный клик (например, после ошибки) не должен дублировать подписки
      unsubscribe();

      if (roomIdToJoin) {
        onWS('create_game', handleJoinSuccess);
        onWS('error', handleError);
        const payload: AddUserToRoomPayload = { indexRoom: roomIdToJoin, name: nickname, password };
        sendWS('add_user_to_room', payload);
      } else {
        onWS('reg', handleReg);
        onWS('error', handleError);
        sendWS('reg', { name: nickname, password });
      }
    });

    return modal;
  };

  let capturedPassword = '';

  const modal = createModal();

  function unsubscribe(): void {
    offWS('reg', handleReg);
    offWS('create_game', handleJoinSuccess);
    offWS('error', handleError);
  }

  function cleanup(): void {
    modal.remove();
    document.body.classList.remove('no-scroll');
    unsubscribe();
  }

  function handleReg(data: RegResponse): void {
    if (data.error) {
      alert(`Ошибка: ${data.errorText}`);
      return;
    }

    setPlayerIndex(data.index);
    cleanup();

    const payload: CreateRoomPayload = { password: capturedPassword };
    sendWS('create_room', payload);

    showWaitingScreen(
      () => {
        homePage();
      },
      () => {
        showGameScreen(999, 1, () => window.location.reload());
      },
    );
  }

  function handleJoinSuccess(data: CreateGamePayload): void {
    setPlayerIndex(data.idPlayer);
    cleanup();
    showGameStartedPlaceholder(data.idGame);
  }

  function handleError(errText: string): void {
    alert(`Ошибка: ${errText}`);
  }
};

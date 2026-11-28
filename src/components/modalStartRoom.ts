// src/components/modalStartRoom.ts
import { connectWS, sendWS, onWS } from '../utils/servises';
import { offWS } from '../utils/servises';
import { RegPayload, RegResponse } from '../utils/ws';
import { setPlayerIndex } from './initRoomsList';
import { showWaitingScreen } from './screens';
import { homePage } from './homaPage';
import { showGameScreen } from './game';

export const modalStartRoom = (roomIdToJoin?: number): void => {
  connectWS();

  const createModal = (): HTMLElement => {
    const modal = document.createElement('div');
    modal.className = 'modal__overlay';

    const btnText = roomIdToJoin ? 'Войти в игру' : 'Создать комнату';

    modal.innerHTML = `
      <div class="modal">
        <h3 class="modal__title">Ваш никнейм</h3>
        <input type="text" id="input-nickname" class="modal__input modal__input-name" placeholder="nagibator67"/>
        
        <h3 class="modal__title">Пароль (для аккаунта)</h3>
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
      modal.remove();
      document.body.classList.remove('no-scroll');
    });

    modal.addEventListener('click', (e: MouseEvent) => {
      if (e.target instanceof HTMLElement && e.target.classList.contains('modal__overlay')) {
        modal.remove();
        document.body.classList.remove('no-scroll');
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

      const regData: RegPayload = { name: nickname, password: password };
      sendWS('reg', regData);
    });

    return modal;
  };

  const modal = createModal();

  onWS('reg', (data: RegResponse) => {
    if (data.error) {
      alert(`Ошибка: ${data.errorText}`);
      return;
    }

    setPlayerIndex(data.index);
    console.log('Успешная регистрация, ваш index:', data.index);

    if (roomIdToJoin) {
      sendWS('add_user_to_room', { indexRoom: roomIdToJoin });
    } else {
      sendWS('create_room');
      showWaitingScreen(
        () => {
          homePage();
        },
        () => {
          console.log('Пропускаем ожидание и начинаем игру (Dev Mode)');
        },
      );
    }

    modal.remove();
    document.body.classList.remove('no-scroll');
  });

  onWS('error', (errText: string) => {
    alert(`Ошибка сервера: ${errText}`);
  });

  function cleanup(): void {
    modal.remove();
    document.body.classList.remove('no-scroll');
    offWS('reg', handleReg);
    offWS('error', handleError);
  }

  function handleReg(data: RegResponse): void {
    if (data.error) {
      alert(`Ошибка: ${data.errorText}`);
      return;
    }

    setPlayerIndex(data.index);

    if (roomIdToJoin) {
      sendWS('add_user_to_room', { indexRoom: roomIdToJoin });
      cleanup();
    } else {
      sendWS('create_room');
      cleanup();

      showWaitingScreen(
        () => {
          homePage();
        },
        () => {
          showGameScreen(999, 1, () => window.location.reload());
        },
      );
    }
  }

  function handleError(errText: string): void {
    alert(`Ошибка сервера: ${errText}`);
  }
};

// const showWaitingScreen = (): void => {
//   const container = document.querySelector('#app');
//   if (!container) return;

//   container.innerHTML = `
//     <div class="waiting-screen">
//       <h2>Комната создана!</h2>
//       <p>Ожидание второго игрока...</p>
//       <div class="loader"></div>
//     </div>
//   `;
// };

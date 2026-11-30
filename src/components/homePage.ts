import shipsImg from '../assets/shipsMain.png';
import { modalStartRoom } from './modalStartRoom';
import { initRoomsList } from './initRoomsList';
import { connectWS, onWS, offWS } from '../utils/servises';
import { setPlayerIndex } from './initRoomsList';
import { showGameScreen } from './game';
import { CreateGamePayload } from '../utils/ws';

const developers = [
  {
    name: 'Хусан',
    github: 'husanGuru',
    role: 'Сервер и логика игры',
    contribution: [
      'Структура проекта и инструменты: TypeScript, Vite, Vitest, Husky',
      'Ассеты игры: корабли, иконки, фон, звуки',
      'Сервер на WebSocket: комнаты, ходы, выстрелы',
      'Логика игры: попадание, промах, потопление, конец игры',
      'Настройки звука, деплой через GitHub Actions',
    ],
  },
  {
    name: 'Данил',
    github: 'HoneySafonovets',
    role: 'Интерфейс и экраны игры',
    contribution: [
      'Главная страница «О нас» со списком комнат',
      'Комната ожидания второго игрока',
      'Экран расстановки кораблей',
      'Экран боя с двумя полями',
      'Экран результата: победа или поражение',
    ],
  },
];

const renderDevCard = (dev: (typeof developers)[number]): string => `
  <article class="dev-card">
    <div class="dev-card__header">
      <img class="dev-card__avatar" src="https://github.com/${dev.github}.png?size=112" alt="${dev.github}" />
      <div>
        <h3 class="dev-card__name">${dev.name}</h3>
        <a class="dev-card__github" href="https://github.com/${dev.github}" target="_blank">@${dev.github}</a>
      </div>
    </div>
    <p class="dev-card__role">${dev.role}</p>
    <ul class="dev-card__list">
      ${dev.contribution.map((item) => `<li>${item}</li>`).join('')}
    </ul>
  </article>
`;

const handleCreateGame = (data: CreateGamePayload): void => {
  setPlayerIndex(data.idPlayer);
  showGameScreen(data.idGame, data.idPlayer, homePage);
};

export function homePage() {
  connectWS();

  const container = document.querySelector('#app');

  container?.classList.add('container');

  if (container) {
    container.innerHTML = `
    <header class="header">
      <img class="header__img" src="${shipsImg}" alt="Ships">
      <h1 class="header__title">Игра "Морской бой"</h1>
    </header>

    <main class="main">
      <section class="main__devs">
        <h2 class="main__title">Игра разработана</h2>
        <div class="devs">${developers.map(renderDevCard).join('')}</div>
      </section>

      <p class="main__description"> 
        «Морской бой» — игра для двух участников, в которой игроки по очереди называют или сообщают иным способом координаты на карте соперника.
        Если у противника имеется корабль с этими координатами, то корабль или его палуба (дека) поражается, попавший делает ещё один ход.
        Цель игрока: первым уничтожить все корабли противника.
      </p>

      <div class="main__rooms-list" id="available-rooms">
        <!-- Сюда модуль initRoomsList будет рендерить список комнат или заглушку -->
      </div>

      <div class="main__fight">
        Создать комнату
      </div>
    </main>
  `;
  }

  // Создать комнату для игры
  document.querySelector('.main__fight')?.addEventListener('click', () => {
    modalStartRoom();
  });

  // Отрисовка комнат
  initRoomsList();

  // Старт игры
  offWS('create_game', handleCreateGame);
  onWS('create_game', handleCreateGame);
}

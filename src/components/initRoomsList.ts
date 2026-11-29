// src/components/roomsList.ts
import { onWS } from '../utils/servises';
import { UpdateRoomPayload } from '../utils/ws';
import { modalStartRoom } from './modalStartRoom';

let currentPlayerIndex: number | null = null;

export const setPlayerIndex = (index: number): void => {
  currentPlayerIndex = index;
};

export const getPlayerIndex = (): number | null => currentPlayerIndex;

export const initRoomsList = (): void => {
  const roomsContainer = document.getElementById('available-rooms');
  if (!roomsContainer) return;

  onWS('update_room', (rooms: UpdateRoomPayload) => {
    renderRooms(roomsContainer, rooms);
  });
};

const renderRooms = (container: HTMLElement, rooms: UpdateRoomPayload): void => {
  // 1. Если комнат нет вообще
  if (!rooms || rooms.length === 0) {
    container.innerHTML = `<p class="no-rooms-message">Свободных комнат пока нет. Создайте свою!</p>`;
    return;
  }

  // 2. Фильтруем комнаты, где ждет ровно 1 игрок
  const availableRooms = rooms.filter((room) => room.roomUsers.length === 1);

  if (availableRooms.length === 0) {
    container.innerHTML = `<p class="no-rooms-message">Все созданные комнаты сейчас заняты.</p>`;
    return;
  }

  container.innerHTML = availableRooms
    .map((room) => {
      const host = room.roomUsers[0];
      if (!host) return '';

      return `
      <div class="room-card">
        <div>
          <strong>Комната #${room.roomId}</strong>
          <span class="room-host">(Хост: ${host.name})</span>
        </div>
        <button class="join-room-btn" data-room-id="${room.roomId}">
          Присоединиться
        </button>
      </div>
    `;
    })
    .join('');

  const buttons = container.querySelectorAll('.join-room-btn');
  buttons.forEach((btn) => {
    btn.addEventListener('click', (e: Event) => {
      const target = e.target as HTMLButtonElement;
      const roomId = Number(target.dataset.roomId);
      handleJoinRoom(roomId);
    });
  });
};

const handleJoinRoom = (roomId: number): void => {
  modalStartRoom(roomId);
};

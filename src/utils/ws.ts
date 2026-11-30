export interface WSMessage {
  type: string;
  data: string;
  id: number;
}

// reg
export interface RegPayload {
  name: string;
  password: string;
}
export interface RegResponse {
  name: string;
  index: number;
  error: boolean;
  errorText: string;
}

// create_room
export interface CreateRoomPayload {
  password: string;
}

// add_user_to_room
export interface AddUserToRoomPayload {
  indexRoom: number;
  name: string;
  password: string;
}

// create_game
export interface CreateGamePayload {
  idGame: number;
  idPlayer: number;
}

// update_room
export interface RoomUser {
  name: string;
  index: number;
}
export interface RoomInfo {
  roomId: number;
  roomUsers: RoomUser[];
}
export type UpdateRoomPayload = RoomInfo[];

// turn
export interface TurnPayload {
  currentPlayer: number;
}

// attack
export interface AttackPayload {
  position: { x: number; y: number };
  currentPlayer: number;
  status: 'miss' | 'shot' | 'killed';
}

// finish
export interface FinishPayload {
  winPlayer: number;
}

export interface Ship {
  position: { x: number; y: number };
  direction: boolean;
  length: 1 | 2 | 3 | 4;
  type: 'small' | 'medium' | 'large' | 'huge';
}

import path from "path";
import { fileURLToPath } from "url";
import http from "http";
import dotenv from "dotenv";
import { WebSocketServer } from "ws";
import {
  AddShipsRequestType,
  AddToRoomRequestType,
  AttackRequestType,
  ClientResponse,
  CreateRoomRequestType,
  RegRequestType,
  SurrenderRequestType,
} from "./types/request.type";
import { AuthedWebSocket, MessageTypes } from "./types/index.type";
import reg from "./controllers/reg";
import {
  addShips,
  attack,
  createRoom,
  joinRoom,
  updateRoomState,
  updateWinners,
} from "./controllers/game";
import {
  getRoomById,
  getRoomsByPlayer,
  removeWaitingRoomsByPlayer,
} from "./store/rooms";
import Room from "./entities/Room";
import { innerParse } from "./utils/innerParse";
import { innerStringify } from "./utils/innerStringify";
import {
  coordKey,
  getRandomUnattackedCell,
  isPlayerDefeated,
} from "./utils/attackShips";
import { addWinners } from "./store/winners";
import { getPlayerById } from "./store/players";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const PORT = Number(process.env.PORT) || 3000;

const httpServer = http.createServer((_req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("Battleship WS server is running");
});

const wss = new WebSocketServer({ server: httpServer });

httpServer.listen(PORT, () => {
  console.log(`WebSocket server listening on port ${PORT}`);
});

const users = new Map<number, AuthedWebSocket>();

function finishGame(room: Room, winnerId: number) {
  const isStarted = Object.keys(room.ships).length > 1;
  room.isFinished = true;
  room.currentPlayer = undefined;

  const finish = innerStringify({
    type: MessageTypes.FINISH,
    data: { winPlayer: winnerId },
    id: 0,
  });
  room.players.forEach((id) => users.get(id)?.send(finish));

  // если вышли во время расстановки, победу не засчитываем
  if (!isStarted) return;

  addWinners({ name: getPlayerById(winnerId)!.name });
  const winners = innerStringify(updateWinners());
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) client.send(winners);
  });
}

function leaveGame(room: Room | undefined, playerId: number) {
  if (!room || room.isFinished || !room.players.includes(playerId)) return;
  const winnerId = room.players.find((player) => player !== playerId);
  if (winnerId !== undefined) finishGame(room, winnerId);
}

function handleAttack(ws: AuthedWebSocket, gameId: number, x: number, y: number) {
  const room = getRoomById(gameId);
  const shooterId = ws.playerId;
  if (!room || shooterId === undefined) return;
  if (room.currentPlayer !== shooterId) return;
  const shots = room.shots[shooterId];
  if (!shots || shots.has(coordKey(x, y))) return;

  const enemyId = room.players.find((player) => player !== shooterId);
  if (enemyId === undefined) return;

  shots.add(coordKey(x, y));
  const result = attack({ gameId, x, y, indexPlayer: shooterId });

  const sendToBoth = (message: { type: MessageTypes; data: unknown; id: number }) => {
    const raw = innerStringify(message);
    ws.send(raw);
    users.get(enemyId)?.send(raw);
  };

  result.feedback.forEach((feedback) => {
    sendToBoth({
      type: MessageTypes.ATTACK,
      data: {
        position: { x: feedback.x, y: feedback.y },
        currentPlayer: shooterId,
        status: feedback.type,
      },
      id: 0,
    });
  });

  const killed = result.feedback.some((feedback) => feedback.type === "killed");
  if (killed && isPlayerDefeated(room.ships[enemyId], room.hitMap[enemyId])) {
    finishGame(room, shooterId);
    return;
  }

  const hit = result.feedback.some((feedback) => feedback.type !== "miss");
  room.currentPlayer = hit ? shooterId : enemyId;
  sendToBoth({ type: MessageTypes.TURN, data: { currentPlayer: room.currentPlayer }, id: 0 });
}

wss.on("connection", (ws: AuthedWebSocket) => {
  wss.on("error", (err) => {
    console.log(err);
  });

  ws.on("close", () => {
    if (!ws.playerId) return;

    const playerId = ws.playerId;
    users.delete(playerId);
    removeWaitingRoomsByPlayer(playerId);
    getRoomsByPlayer(playerId).forEach((room) => leaveGame(room, playerId));

    const availableRooms = updateRoomState();
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(innerStringify(availableRooms));
      }
    });
  });

  ws.on("message", async (data) => {
    try {
      const dataParsed: ClientResponse = innerParse(data.toString());
      console.log(dataParsed);

      switch (dataParsed.type) {
        case MessageTypes.REG: {
          const result = reg(dataParsed.data as RegRequestType, ws);

          if (!result.data.error && result.data.index) {
            users.set(result.data.index, ws);
          }
          ws.send(innerStringify(result));

          const availableRooms = updateRoomState();
          const winners = updateWinners();

          wss.clients.forEach((client) => {
            if (client.readyState === WebSocket.OPEN) {
              client.send(innerStringify(availableRooms));
              client.send(innerStringify(winners));
            }
          });

          break;
        }
        case MessageTypes.CREATE_ROOM: {
          if (ws.playerId) {
            const { password } = dataParsed.data as CreateRoomRequestType;
            createRoom(ws.playerId, password);
            const availableRooms = updateRoomState();

            wss.clients.forEach((client) => {
              if (client.readyState === WebSocket.OPEN) {
                client.send(innerStringify(availableRooms));
              }
            });
          }
          break;
        }
        case MessageTypes.UPDATE_WINNERS: {
          const result = updateWinners();
          ws.send(innerStringify(result));

          break;
        }
        case MessageTypes.CREATE_GAME: {
          if (ws.playerId) {
            createRoom(ws.playerId, "");
            const result = updateRoomState();

            ws.send(innerStringify(result));
          }
          break;
        }
        case MessageTypes.ADD_USER_TO_ROOM: {
          const joinData = dataParsed.data as AddToRoomRequestType;
          const result = joinRoom(joinData);

          if (result.error) {
            ws.send(
              innerStringify({
                type: MessageTypes.ERROR,
                data: result.errorText,
                id: 0,
              })
            );
            break;
          }

          ws.playerId = result.idPlayer;
          users.set(result.idPlayer, ws);

          const availableRooms = updateRoomState();
          wss.clients.forEach((client) => {
            if (client.readyState === WebSocket.OPEN) {
              client.send(innerStringify(availableRooms));
            }
          });

          ws.send(
            innerStringify({
              type: MessageTypes.CREATE_GAME,
              data: { idGame: result.idGame, idPlayer: result.idPlayer },
              id: 0,
            })
          );
          const hostPlayerId = getRoomById(result.idGame).players.find(
            (player) => player !== result.idPlayer
          )!;
          users.get(hostPlayerId)?.send(
            innerStringify({
              type: MessageTypes.CREATE_GAME,
              data: { idGame: result.idGame, idPlayer: hostPlayerId },
              id: 0,
            })
          );
          break;
        }
        case MessageTypes.UPDATE_ROOM: {
          const result = updateRoomState();
          ws.send(innerStringify(result));

          break;
        }
        case MessageTypes.ADD_SHIPS: {
          const shipsData = dataParsed.data as AddShipsRequestType;
          addShips(shipsData);

          const room = getRoomById(shipsData.gameId);

          if (room && Object.keys(room.ships).length > 1) {
            ws.send(
              innerStringify({
                type: MessageTypes.START_GAME,
                data: {
                  ships: shipsData.ships,
                  currentPlayerIndex: shipsData.indexPlayer,
                },
                id: 0,
              })
            );

            const hostPlayerId = room.players.find(
              (player) => player !== shipsData.indexPlayer
            )!;
            users.get(hostPlayerId)?.send(
              innerStringify({
                type: MessageTypes.START_GAME,
                data: {
                  ships: room.ships[hostPlayerId],
                  currentPlayerIndex: hostPlayerId,
                },
                id: 0,
              })
            );

            room.currentPlayer = shipsData.indexPlayer;
            const turnMessage = innerStringify({
              type: MessageTypes.TURN,
              data: { currentPlayer: room.currentPlayer },
              id: 0,
            });
            ws.send(turnMessage);
            users.get(hostPlayerId)?.send(turnMessage);
          }

          break;
        }
        case MessageTypes.ATTACK: {
          const { gameId, x, y } = dataParsed.data as AttackRequestType;
          handleAttack(ws, gameId, x, y);
          break;
        }
        case MessageTypes.SURRENDER: {
          const { gameId } = dataParsed.data as SurrenderRequestType;
          if (ws.playerId !== undefined) leaveGame(getRoomById(gameId), ws.playerId);
          break;
        }
        case MessageTypes.RANDOM_ATTACK: {
          const { gameId } = dataParsed.data as { gameId: number };
          const room = getRoomById(gameId);
          if (!room || ws.playerId === undefined) break;

          const cell = getRandomUnattackedCell(room.shots[ws.playerId] ?? new Set());
          if (cell) handleAttack(ws, gameId, cell[0], cell[1]);
          break;
        }
        default:
          break;
      }
    } catch (err) {
      console.log(err);
    }
  });
});

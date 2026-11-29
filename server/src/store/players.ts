import { RegRequestType } from "src/types/request.type";

import Player from "../entities/Player";

const players: Player[] = [];

export function getPlayers() {
  return players.values();
}
export function getPlayerById(playerId: number) {
  return players.find((player) => player.id === playerId);
}

export function login({ name, password }: RegRequestType) {
  const existingPlayer = players.find((p) => p.name === name);

  if (existingPlayer) {
    if (existingPlayer.password !== password) {
      throw new Error("Wrong password");
    }
    return { ...existingPlayer };
  }

  const newPlayer = new Player({
    name,
    password,
    id: players.length > 0 ? Math.max(...players.map((p) => p.id)) + 1 : 1,
  });
  players.push(newPlayer);
  return { ...newPlayer };
}

export function getOrCreatePlayerByName(name: string) {
  const existingPlayer = players.find((p) => p.name === name);
  if (existingPlayer) {
    return { ...existingPlayer };
  }

  const newPlayer = new Player({
    name,
    password: "",
    id: players.length > 0 ? Math.max(...players.map((p) => p.id)) + 1 : 1,
  });
  players.push(newPlayer);
  return { ...newPlayer };
}

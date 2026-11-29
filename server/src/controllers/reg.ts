import { login } from "src/store/players";
import { AuthedWebSocket, MessageTypes } from "src/types/index.type";
import { RegRequestType } from "src/types/request.type";

export default function reg(data: RegRequestType, ws: AuthedWebSocket) {
  if (!data?.name || !data?.password) {
    return {
      type: MessageTypes.REG,
      data: {
        error: true,
        errorText: "Name or password not provided",
      },
      id: 0,
    };
  }
  try {
    const player = login(data);
    ws.playerId = player.id;
    return {
      type: MessageTypes.REG,
      data: {
        name: player.name,
        index: player.id,
        error: false,
        errorText: "",
      },
      id: 0,
    };
  } catch (err) {
    return {
      type: MessageTypes.REG,
      data: {
        name: data.name,
        index: -1,
        error: true,
        errorText: err instanceof Error ? err.message : "Login failed",
      },
      id: 0,
    };
  }
}

# WebSocket API

Подключение: `ws://localhost:3000` (dev, `npm run dev:server`) или `wss://<твой-домен-на-render>` в проде.

Один сокет на клиента. Никакого токена — только имя/пароль в `reg`.

## Формат сообщения

Везде одна и та же обёртка:

```json
{ "type": "reg", "data": "{\"name\":\"bob\",\"password\":\"123\"}", "id": 0 }
```

Важно: `data` — это **строка с JSON внутри**, а не объект. Двойное кодирование и на отправке, и на получении. `id` всегда `0`, можно не трогать.

Отправка:

```js
ws.send(JSON.stringify({
  type: 'reg',
  data: JSON.stringify({ name, password }),
  id: 0,
}));
```

Получение:

```js
ws.onmessage = (event) => {
  const { type, data } = JSON.parse(event.data);
  const payload = data ? JSON.parse(data) : null;
  // дальше работаем с payload по type
};
```

Ниже везде `data` — это уже распарсенный `payload`, как в примере выше.

## Игрок и его id

После `reg` сервер присваивает тебе `index` (число) — это твой `playerId`/`indexPlayer` во всех остальных сообщениях. Его нужно запомнить и подставлять дальше.

## Ход игры

1. `reg` → тебе приходит твой `index`, + всем клиентам рассылается `update_room` и `update_winners`
2. `create_room` → создаёшь комнату, ждёшь второго игрока
3. второй игрок шлёт `add_user_to_room` с `indexRoom` этой комнаты → оба игрока получают `create_game` с `idGame`
4. оба шлют `add_ships` → когда прислали оба — обоим приходит `start_game` (каждому свои корабли) и `turn` (кто ходит первым)
5. `attack` / `random_attack` → приходит `attack` (результат выстрела) и `turn` (кто ходит дальше), по кругу
6. когда у кого-то потоплены все корабли — обоим приходит `finish`, всем — обновлённый `update_winners`

## Типы сообщений

### `reg`
- **client → server**: `{ name: string, password: string }`
- **server → client**: `{ name, index, error: boolean, errorText: string }`

Пароль не проверяется для уже существующих имён — это просто логин по имени, без защиты.

### `create_room`
- **client → server**: без данных
- **server → все клиенты**: `update_room` с актуальным списком свободных комнат

(`create_game` входящим сообщением делает то же самое, плюс шлёт `update_room` создателю лично — по факту дублирует `create_room`, используй `create_room`)

### `add_user_to_room`
- **client → server**: `{ indexRoom: number }`
- **server → оба игрока комнаты**: `create_game` с `{ idGame, idPlayer }` — `idGame` сохраняем, он нужен во всех следующих сообщениях по этой игре
- **server → все клиенты**: `update_room`

### `add_ships`
- **client → server**: `{ gameId, indexPlayer, ships }`
- **server → оба игрока**, когда оба прислали корабли:
  - `start_game` с `{ ships, currentPlayerIndex }` — `ships` это **твои собственные** корабли (сервер не палит корабли соперника)
  - `turn` с `{ currentPlayerIndex }` — кто ходит первым

Корабль (`Ship`):
```ts
{
  position: { x: number, y: number }, // 0..9
  direction: boolean,                 // true — вертикально, false — горизонтально
  length: 1 | 2 | 3 | 4,
  type: 'small' | 'medium' | 'large' | 'huge', // 1/2/3/4 палубы соответственно
}
```
Поле боя 10×10, координаты `0..9`.

### `attack` / `random_attack`
- **client → server**: `attack` — `{ gameId, indexPlayer, x, y }`; `random_attack` — `{ gameId, indexPlayer }` (сервер сам выбирает ещё не простреленную клетку)
- **server → оба игрока**: одно или несколько сообщений `attack`, по одному на каждую задетую клетку:
  `{ position: {x, y}, currentPlayer, status: 'miss' | 'shot' | 'killed' }`
  (при потоплении корабля — отдельное сообщение `killed` по клетке попадания плюс `miss` по всем клеткам вокруг)
- **server → оба игрока**: следом `turn` с `{ currentPlayer }` — при `shot`/`killed` ход остаётся у стрелявшего, при `miss` переходит сопернику
- если этим выстрелом потоплен последний корабль соперника — дополнительно `finish` с `{ winPlayer }` обоим игрокам и `update_winners` всем клиентам

### `turn` (только server → client)
`{ currentPlayer: number }`

### `finish` (только server → client)
`{ winPlayer: number }`

### `update_room` (только server → client, рассылка всем)
`[{ roomId: number, roomUsers: [{ name: string, index: number }] }]` — только комнаты, где ждёт один игрок

### `update_winners` (только server → client, рассылка всем)
`[{ name: string, wins: number }]`

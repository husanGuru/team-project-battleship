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
2. `create_room` с паролем комнаты → создаёшь комнату, ждёшь второго игрока
3. второй игрок шлёт `add_user_to_room` с `indexRoom`, своим именем и **паролем этой комнаты** → оба игрока получают `create_game` с `idGame`
4. оба шлют `add_ships` → когда прислали оба — обоим приходит `start_game` (каждому свои корабли) и `turn` (кто ходит первым)
5. `attack` / `random_attack` → приходит `attack` (результат выстрела) и `turn` (кто ходит дальше), по кругу
6. когда у кого-то потоплены все корабли — обоим приходит `finish`, всем — обновлённый `update_winners`

## Два разных пароля — не путать

- Пароль в `reg` — это **пароль аккаунта/никнейма** (защищает от повторной регистрации под чужим именем). Проверяется только при повторном логине под уже существующим именем; для нового имени подходит любой пароль.
- Пароль в `create_room` / `add_user_to_room` — это **пароль комнаты** (как код приглашения). Его задаёт создатель при создании комнаты, и его же должен ввести второй игрок при входе — независимо от того, какое имя он использует и какой у него аккаунтный пароль.

## Типы сообщений

### `reg`
- **client → server**: `{ name: string, password: string }`
- **server → client**: `{ name, index, error: boolean, errorText: string }`

Пароль — аккаунтный. Для нового имени принимается любой; для существующего имени должен совпадать с тем, что было при первой регистрации, иначе `error: true`.

### `create_room`
- **client → server**: `{ password: string }` — пароль этой комнаты
- **server → все клиенты**: `update_room` с актуальным списком свободных комнат

(`create_game` входящим сообщением делает то же самое, плюс шлёт `update_room` создателю лично — по факту дублирует `create_room`, используй `create_room`)

### `add_user_to_room`
- **client → server**: `{ indexRoom: number, name: string, password: string }` — `name` может быть любым (регистрация по месту, без предварительного `reg`), `password` должен совпадать с паролем комнаты
- **server → присоединившийся**: `create_game` с `{ idGame, idPlayer }`
- **server → хост комнаты**: тот же `create_game` с его собственным `idPlayer`
- **server → все клиенты**: `update_room`
- при неверном пароле комнаты: **server → присоединяющийся**: `{ type: "error", data: "Wrong room password" }`, в комнату не добавляется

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
